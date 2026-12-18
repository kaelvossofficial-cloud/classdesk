"""Deterministic grading, tie-aware ranking, and remark calculation engine."""

from __future__ import annotations

from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from typing import Any

ABSENT_MARKERS = {"A", "ABS", "ABSENT"}
MEDICAL_MARKERS = {"M", "MED", "LEAVE", "MEDICAL"}
ELECTIVE_MARKERS = {"", "-", "N/A", "NA", "EXEMPT", "NONE", "NULL"}


def _to_decimal(val: Any) -> Decimal | None:
    if val is None or isinstance(val, bool):
        return None
    if isinstance(val, Decimal):
        return val
    s = str(val).strip()
    if not s:
        return None
    try:
        return Decimal(s)
    except (InvalidOperation, ValueError):
        return None


def _round1(val: Decimal) -> Decimal:
    return val.quantize(Decimal("0.1"), rounding=ROUND_HALF_UP)


def _format_num(val: Decimal) -> str:
    if val == val.to_integral_value():
        return str(int(val))
    s = format(val.normalize(), "f")
    return s.rstrip("0").rstrip(".") if "." in s else s


def format_ordinal(n: int | None) -> str:
    if n is None or n <= 0:
        return "—"
    if 11 <= (n % 100) <= 13:
        suffix = "th"
    else:
        suffix = {1: "st", 2: "nd", 3: "rd"}.get(n % 10, "th")
    return f"{n}{suffix}"


def classify_marker(raw: Any) -> str:
    """Return 'ABSENT', 'MEDICAL', 'ELECTIVE', or 'NUMERIC'."""
    if raw is None:
        return "ELECTIVE"
    if isinstance(raw, (int, float, Decimal)) and not isinstance(raw, bool):
        return "NUMERIC"
    s = str(raw).strip()
    upper = s.upper()
    if upper in ELECTIVE_MARKERS:
        return "ELECTIVE"
    if upper in ABSENT_MARKERS:
        return "ABSENT"
    if upper in MEDICAL_MARKERS:
        return "MEDICAL"
    if _to_decimal(s) is not None:
        return "NUMERIC"
    return "ELECTIVE"


def lookup_grade(percentage: Decimal, grading_scale: list[dict[str, Any]]) -> tuple[str, float]:
    ordered = sorted(grading_scale, key=lambda x: float(x.get("min", 0)), reverse=True)
    pct_num = float(percentage)
    for tier in ordered:
        if pct_num >= float(tier.get("min", 0)):
            return str(tier.get("grade", "F")), float(tier.get("gpa", 0.0))
    if ordered:
        last = ordered[-1]
        return str(last.get("grade", "F")), float(last.get("gpa", 0.0))
    return "F", 0.0


def min_passing_threshold(grading_scale: list[dict[str, Any]]) -> Decimal:
    non_zero = [Decimal(str(t.get("min", 0))) for t in grading_scale if float(t.get("min", 0)) > 0]
    if not non_zero:
        return Decimal("33")
    return min(non_zero)


def evaluate_subject_mark(
    subject: dict[str, Any],
    raw_value: Any,
    grading_scale: list[dict[str, Any]],
) -> dict[str, Any]:
    """Evaluate a single subject cell (standard numeric/marker or theory+practical)."""
    has_practical = bool(subject.get("has_practical"))
    max_marks = _to_decimal(subject.get("max_marks", 100)) or Decimal("100")
    pass_marks = _to_decimal(subject.get("pass_marks", 33)) or Decimal("33")
    theory_max = _to_decimal(subject.get("theory_max"))
    practical_max = _to_decimal(subject.get("practical_max"))

    if has_practical and isinstance(raw_value, dict):
        t_raw = raw_value.get("theory")
        p_raw = raw_value.get("practical")
        t_kind = classify_marker(t_raw)
        p_kind = classify_marker(p_raw)

        if t_kind == "ELECTIVE" and p_kind == "ELECTIVE":
            return {
                "key": subject["key"],
                "label": subject["label"],
                "kind": "ELECTIVE",
                "obtained": None,
                "max": None,
                "display_obtained": "—",
                "display_theory": "—",
                "display_practical": "—",
                "display_max": _format_num(max_marks),
                "passed": True,
                "grade": "—",
            }
        if t_kind == "MEDICAL" and p_kind in ("MEDICAL", "ELECTIVE"):
            return {
                "key": subject["key"],
                "label": subject["label"],
                "kind": "MEDICAL",
                "obtained": None,
                "max": None,
                "display_obtained": "MED",
                "display_theory": "MED" if t_kind == "MEDICAL" else "—",
                "display_practical": "MED" if p_kind == "MEDICAL" else "—",
                "display_max": _format_num(max_marks),
                "passed": True,
                "grade": "MED",
            }

        t_val = _to_decimal(t_raw) if t_kind == "NUMERIC" else Decimal("0")
        p_val = _to_decimal(p_raw) if p_kind == "NUMERIC" else Decimal("0")
        total_obt = (t_val or Decimal("0")) + (p_val or Decimal("0"))
        any_absent = (t_kind == "ABSENT") or (p_kind == "ABSENT")

        # Component pass check: proportional 33% if theory_max/practical_max defined
        component_fail = False
        if theory_max and t_kind == "NUMERIC" and t_val is not None:
            t_pass = (theory_max * pass_marks / max_marks) if max_marks > 0 else Decimal("0")
            if t_val < t_pass.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP):
                component_fail = True
        if practical_max and p_kind == "NUMERIC" and p_val is not None:
            p_pass = (practical_max * pass_marks / max_marks) if max_marks > 0 else Decimal("0")
            if p_val < p_pass.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP):
                component_fail = True

        passed = (not any_absent) and (total_obt >= pass_marks) and (not component_fail)
        pct = _round1((total_obt / max_marks) * Decimal("100")) if max_marks > 0 else Decimal("0")
        subj_grade, _ = lookup_grade(pct, grading_scale)

        return {
            "key": subject["key"],
            "label": subject["label"],
            "kind": "ABSENT" if (t_kind == "ABSENT" and p_kind == "ABSENT") else ("PARTIAL_ABS" if any_absent else "NUMERIC"),
            "obtained": total_obt,
            "max": max_marks,
            "display_obtained": "ABS" if (t_kind == "ABSENT" and p_kind == "ABSENT") else _format_num(total_obt),
            "display_theory": "ABS" if t_kind == "ABSENT" else ("MED" if t_kind == "MEDICAL" else ("—" if t_kind == "ELECTIVE" else _format_num(t_val or Decimal("0")))),
            "display_practical": "ABS" if p_kind == "ABSENT" else ("MED" if p_kind == "MEDICAL" else ("—" if p_kind == "ELECTIVE" else _format_num(p_val or Decimal("0")))),
            "display_max": _format_num(max_marks),
            "passed": passed,
            "grade": "ABS" if (t_kind == "ABSENT" and p_kind == "ABSENT") else subj_grade,
        }

    # Standard single-score subject (also handle if raw_value is a dict mistakenly)
    if isinstance(raw_value, dict):
        t_v = raw_value.get("theory")
        p_v = raw_value.get("practical")
        if classify_marker(t_v) == "NUMERIC" or classify_marker(p_v) == "NUMERIC":
            raw_value = (_to_decimal(t_v) or Decimal("0")) + (_to_decimal(p_v) or Decimal("0"))
        else:
            raw_value = t_v if t_v is not None else p_v

    kind = classify_marker(raw_value)
    if kind == "ELECTIVE":
        return {
            "key": subject["key"],
            "label": subject["label"],
            "kind": "ELECTIVE",
            "obtained": None,
            "max": None,
            "display_obtained": "—",
            "display_theory": "—",
            "display_practical": "—",
            "display_max": _format_num(max_marks),
            "passed": True,
            "grade": "—",
        }
    if kind == "MEDICAL":
        return {
            "key": subject["key"],
            "label": subject["label"],
            "kind": "MEDICAL",
            "obtained": None,
            "max": None,
            "display_obtained": "MED",
            "display_theory": "MED",
            "display_practical": "—",
            "display_max": _format_num(max_marks),
            "passed": True,
            "grade": "MED",
        }
    if kind == "ABSENT":
        return {
            "key": subject["key"],
            "label": subject["label"],
            "kind": "ABSENT",
            "obtained": Decimal("0"),
            "max": max_marks,
            "display_obtained": "ABS",
            "display_theory": "ABS",
            "display_practical": "—",
            "display_max": _format_num(max_marks),
            "passed": False,
            "grade": "ABS",
        }

    val = _to_decimal(raw_value) or Decimal("0")
    passed = val >= pass_marks
    pct = _round1((val / max_marks) * Decimal("100")) if max_marks > 0 else Decimal("0")
    subj_grade, _ = lookup_grade(pct, grading_scale)
    return {
        "key": subject["key"],
        "label": subject["label"],
        "kind": "NUMERIC",
        "obtained": val,
        "max": max_marks,
        "display_obtained": _format_num(val),
        "display_theory": _format_num(val),
        "display_practical": "—",
        "display_max": _format_num(max_marks),
        "passed": passed,
        "grade": subj_grade,
    }


def generate_auto_remark(
    percentage: float | None,
    status: str,
    grade: str,
    student_name: str,
    grading_scale: list[dict[str, Any]],
) -> str:
    first_name = (student_name or "Student").strip().split()[0]
    if status == "Absent":
        return f"{first_name} was marked absent across exams; please contact the exam office."
    pct = percentage or 0.0
    ordered = sorted(grading_scale, key=lambda x: float(x.get("min", 0)), reverse=True)
    matched_remark = ""
    for tier in ordered:
        if pct >= float(tier.get("min", 0)):
            matched_remark = str(tier.get("remark", "")).strip()
            break
    if status == "Fail":
        return (
            f"{first_name} needs focused support in weaker subjects. "
            f"{matched_remark or 'Regular daily practice and parent review advised.'}"
        ).strip()
    if pct >= 90:
        return matched_remark or f"Outstanding achievement by {first_name}! Keep setting the standard."
    if pct >= 80:
        return matched_remark or f"Excellent term performance by {first_name}. Keep up the momentum."
    if pct >= 70:
        return matched_remark or f"Very good progress by {first_name}; aim for distinction next term."
    if pct >= 60:
        return matched_remark or f"Good steady work by {first_name}; consistent revision will lift scores."
    return matched_remark or f"Satisfactory progress by {first_name}; continue regular practice."


def compute_batch_results(
    students: list[dict[str, Any]],
    subjects: list[dict[str, Any]],
    grading_scale: list[dict[str, Any]],
) -> dict[str, Any]:
    """Compute totals, percentages, grades, status, competition ranks (1,2,2,4), and benchmarks."""
    overall_min_pass = min_passing_threshold(grading_scale)
    evaluated: list[dict[str, Any]] = []
    subject_highest: dict[str, float] = {s["key"]: 0.0 for s in subjects}

    for stu in students:
        marks_map = stu.get("marks") or {}
        total_obt = Decimal("0")
        total_max = Decimal("0")
        subject_results: list[dict[str, Any]] = []
        taken_count = 0
        absent_count = 0
        any_subject_fail = False

        for subj in subjects:
            res = evaluate_subject_mark(subj, marks_map.get(subj["key"]), grading_scale)
            subject_results.append(res)
            if res["kind"] in ("ELECTIVE", "MEDICAL"):
                continue
            taken_count += 1
            if res["kind"] == "ABSENT":
                absent_count += 1
            if res["kind"] == "PARTIAL_ABS":
                any_subject_fail = True
            if res["obtained"] is not None:
                total_obt += res["obtained"]
                if float(res["obtained"]) > subject_highest[subj["key"]]:
                    subject_highest[subj["key"]] = float(res["obtained"])
            if res["max"] is not None:
                total_max += res["max"]
            if not res["passed"]:
                any_subject_fail = True

        if total_max > 0:
            pct_dec = _round1((total_obt / total_max) * Decimal("100"))
        else:
            pct_dec = Decimal("0.0")

        if taken_count == 0 or absent_count == taken_count:
            status = "Absent"
            grade = "ABS"
            gpa = 0.0
        else:
            grade, gpa = lookup_grade(pct_dec, grading_scale)
            if any_subject_fail or pct_dec < overall_min_pass:
                status = "Fail"
            else:
                status = "Pass"

        evaluated.append(
            {
                **stu,
                "subject_results": subject_results,
                "total_obtained": float(total_obt),
                "total_max": float(total_max),
                "percentage": float(pct_dec),
                "_pct_dec": pct_dec,
                "grade": grade,
                "gpa": gpa,
                "status": status,
                "position": None,
            }
        )

    # Standard competition ranking (1, 2, 2, 4) based on exact rounded percentage descending
    eligible = [e for e in evaluated if e["status"] != "Absent" and e["total_max"] > 0]
    eligible.sort(key=lambda e: (-e["_pct_dec"], -e["total_obtained"], str(e.get("roll_no", ""))))

    last_score: tuple[Decimal, float] | None = None
    last_rank = 0
    for idx, item in enumerate(eligible, start=1):
        score_key = (item["_pct_dec"], item["total_obtained"])
        if last_score is None or item["_pct_dec"] != last_score[0]:
            # Tie on rounded percentage (or exact percentage) shares exact rank!
            rank = idx
            last_score = score_key
            last_rank = rank
        else:
            rank = last_rank
        item["position"] = rank

    percentages = [e["percentage"] for e in eligible]
    class_highest = max(percentages) if percentages else 0.0
    class_average = round(sum(percentages) / len(percentages), 1) if percentages else 0.0

    for item in evaluated:
        item.pop("_pct_dec", None)

    return {
        "students": evaluated,
        "benchmarks": {
            "class_highest": class_highest,
            "class_average": class_average,
            "subject_highest": subject_highest,
            "total_students": len(evaluated),
            "passed_count": sum(1 for e in evaluated if e["status"] == "Pass"),
            "failed_count": sum(1 for e in evaluated if e["status"] == "Fail"),
            "absent_count": sum(1 for e in evaluated if e["status"] == "Absent"),
        },
    }
