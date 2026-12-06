import math
import unittest
from itertools import combinations

from course_data import CourseData


class CourseDataComputationTests(unittest.TestCase):
    def assertAngleAlmostEqual(self, actual, expected):
        difference = (actual - expected + 180) % 360 - 180
        self.assertAlmostEqual(difference, 0, places=7)

    def assertRuleRequires(self, values, required, outputs):
        complete = CourseData(**values)
        for output in outputs:
            with self.subTest(output=output, missing=None):
                self.assertIn(output, complete)

        for count in range(len(required)):
            for included in combinations(required, count):
                incomplete_values = {
                    key: value for key, value in values.items() if key in included
                }
                incomplete = CourseData(**incomplete_values)
                with self.subTest(outputs=outputs, included=included):
                    for output in outputs:
                        self.assertNotIn(output, incomplete)

    def test_heading_derivations_and_wraparound(self):
        from_compass = CourseData(HDC=350, DEV=20, VAR=10)
        self.assertAngleAlmostEqual(from_compass.HDM, 10)
        self.assertAngleAlmostEqual(from_compass.HDT, 20)

        from_true_heading = CourseData(HDT=10, VAR=20, DEV=5)
        self.assertAngleAlmostEqual(from_true_heading.HDM, 350)
        self.assertAngleAlmostEqual(from_true_heading.HDC, 345)

    def test_heading_rules_require_all_inputs(self):
        cases = [
            ({"HDC": 350, "DEV": 20}, ("HDC", "DEV"), ("HDM",)),
            ({"HDM": 350, "VAR": 20}, ("HDM", "VAR"), ("HDT",)),
            ({"HDT": 10, "VAR": 20}, ("HDT", "VAR"), ("HDM",)),
            ({"HDM": 10, "DEV": 5}, ("HDM", "DEV"), ("HDC",)),
            (
                {"HDC": 350, "DEV": 20, "VAR": 10},
                ("HDC", "DEV", "VAR"),
                ("HDT",),
            ),
        ]
        for values, required, outputs in cases:
            with self.subTest(values=values):
                self.assertRuleRequires(values, required, outputs)

    def test_leeway_estimation_defaults_and_limits(self):
        estimated = CourseData(HEL=4, STW=2, LEF=5)
        self.assertAlmostEqual(estimated.LEE, 5)

        high = CourseData(HEL=10, STW=1, LEF=100)
        low = CourseData(HEL=-10, STW=1, LEF=100)
        stopped = CourseData(HEL=10, STW=0, LEF=100)
        self.assertEqual(high.LEE, 30)
        self.assertEqual(low.LEE, -30)
        self.assertEqual(stopped.LEE, 0)
        self.assertEqual(CourseData().LEE, 0)

        supplied = CourseData(HEL=4, STW=2, LEF=5, LEE=-7)
        self.assertEqual(supplied.LEE, -7)

    def test_course_through_water_and_missing_heading(self):
        data = CourseData(HDT=350, LEE=20)
        self.assertAngleAlmostEqual(data.CTW, 10)
        self.assertNotIn("CTW", CourseData(LEE=20))

        default_leeway = CourseData(HDT=350)
        self.assertEqual(default_leeway.LEE, 0)
        self.assertAngleAlmostEqual(default_leeway.CTW, 350)

    def test_set_and_drift_from_ground_and_water_tracks(self):
        current_direction = math.degrees(math.atan2(-4, 5)) % 360
        current_speed = math.sqrt(41)
        data = CourseData(COG=0, SOG=5, CTW=90, STW=4)
        self.assertAngleAlmostEqual(data.SET, current_direction)
        self.assertAlmostEqual(data.DFT, current_speed)

        reverse = CourseData(
            SET=current_direction,
            DFT=current_speed,
            CTW=90,
            STW=4,
        )
        self.assertAngleAlmostEqual(reverse.COG, 0)
        self.assertAlmostEqual(reverse.SOG, 5)

    def test_current_vector_rules_require_all_inputs(self):
        self.assertRuleRequires(
            {"COG": 0, "SOG": 5, "CTW": 90, "STW": 4},
            ("COG", "SOG", "CTW", "STW"),
            ("SET", "DFT"),
        )
        self.assertRuleRequires(
            {"SET": 0, "DFT": 1, "CTW": 90, "STW": 4},
            ("SET", "DFT", "CTW", "STW"),
            ("COG", "SOG"),
        )

    def test_wind_vector_calculations(self):
        apparent = CourseData(AWA=0, AWS=5, STW=4, HDT=0, COG=0, SOG=2)
        self.assertAlmostEqual(apparent.TWA, 0)
        self.assertAlmostEqual(apparent.TWS, 1)
        self.assertAngleAlmostEqual(apparent.AWD, 0)
        self.assertAngleAlmostEqual(apparent.GWD, 0)
        self.assertAlmostEqual(apparent.GWS, 3)

        ground_and_current = CourseData(GWD=0, GWS=5, SET=0, DFT=4)
        self.assertAngleAlmostEqual(ground_and_current.TWD, 0)
        self.assertAlmostEqual(ground_and_current.TWS, 9)
        self.assertRuleRequires(
            {"GWD": 0, "GWS": 5, "SET": 0, "DFT": 4},
            ("GWD", "GWS", "SET", "DFT"),
            ("TWD", "TWS"),
        )

        true_wind = CourseData(TWA=0, TWS=5, STW=2)
        self.assertAngleAlmostEqual(true_wind.AWA, 0)
        self.assertAlmostEqual(true_wind.AWS, 7)

    def test_wind_angle_and_direction_conversions(self):
        apparent = CourseData(AWA=30, HDT=350)
        self.assertAngleAlmostEqual(apparent.AWD, 20)

        true_direction = CourseData(TWA=30, HDT=350)
        self.assertAngleAlmostEqual(true_direction.TWD, 20)

        signed_angle = CourseData(TWD=10, HDT=30)
        self.assertAlmostEqual(signed_angle.TWA, -20)
        unsigned_angle = CourseData(TWD=10, HDT=30, angles360=True)
        self.assertAlmostEqual(unsigned_angle.TWA, 340)

        ground_angle = CourseData(GWD=10, HDT=30)
        self.assertAlmostEqual(ground_angle.GWA, -20)
        unsigned_ground_angle = CourseData(GWD=10, HDT=30, angles360=True)
        self.assertAlmostEqual(unsigned_ground_angle.GWA, 340)

    def test_ground_wind_and_apparent_wind_rules_require_all_inputs(self):
        self.assertRuleRequires(
            {"AWA": 30, "HDT": 350},
            ("AWA", "HDT"),
            ("AWD",),
        )
        self.assertRuleRequires(
            {"TWA": 30, "HDT": 350},
            ("TWA", "HDT"),
            ("TWD",),
        )
        self.assertRuleRequires(
            {"TWD": 10, "HDT": 30},
            ("TWD", "HDT"),
            ("TWA",),
        )
        self.assertRuleRequires(
            {"AWD": 0, "AWS": 5, "COG": 0, "SOG": 2},
            ("AWD", "AWS", "COG", "SOG"),
            ("GWD", "GWS"),
        )
        self.assertRuleRequires(
            {"GWD": 10, "HDT": 30},
            ("GWD", "HDT"),
            ("GWA",),
        )
        self.assertRuleRequires(
            {"TWA": 0, "TWS": 5, "STW": 2},
            ("TWA", "TWS", "STW"),
            ("AWA", "AWS"),
        )
        self.assertRuleRequires(
            {"AWA": 0, "AWS": 5, "STW": 4},
            ("AWA", "AWS", "STW"),
            ("TWA", "TWS"),
        )

    def test_vmg_and_vmc(self):
        data = CourseData(TWD=0, CTW=0, STW=5, BRG=90, COG=90, SOG=4)
        self.assertAlmostEqual(data.VMG, 5)
        self.assertAlmostEqual(data.VMC, 4)

        against_wind_and_course = CourseData(
            TWD=0,
            CTW=180,
            STW=5,
            BRG=180,
            COG=0,
            SOG=4,
        )
        self.assertAlmostEqual(against_wind_and_course.VMG, -5)
        self.assertAlmostEqual(against_wind_and_course.VMC, -4)

        self.assertRuleRequires(
            {"TWD": 0, "CTW": 0, "STW": 5},
            ("TWD", "CTW", "STW"),
            ("VMG",),
        )
        self.assertRuleRequires(
            {"BRG": 90, "COG": 90, "SOG": 4},
            ("BRG", "COG", "SOG"),
            ("VMC",),
        )

    def test_depth_calculations(self):
        data = CourseData(DBT=8, DOT=1.5, DRT=1.4)
        self.assertAlmostEqual(data.DBS, 9.5)
        self.assertAlmostEqual(data.DBK, 8.1)

        self.assertRuleRequires(
            {"DBT": 8, "DOT": 1.5},
            ("DBT", "DOT"),
            ("DBS",),
        )
        self.assertRuleRequires(
            {"DBS": 9.5, "DRT": 1.4},
            ("DBS", "DRT"),
            ("DBK",),
        )

    def test_existing_values_are_preserved_and_nonfinite_values_are_missing(self):
        supplied = CourseData(
            HDC=350,
            DEV=20,
            HDM=40,
            VAR=10,
            HDT=50,
            CTW=60,
            LEE=7,
            DBS=12,
            DBT=8,
            DOT=1,
            DBK=9,
            DRT=1,
        )
        self.assertEqual(supplied.HDM, 40)
        self.assertEqual(supplied.HDT, 50)
        self.assertEqual(supplied.CTW, 60)
        self.assertEqual(supplied.LEE, 7)
        self.assertEqual(supplied.DBS, 12)
        self.assertEqual(supplied.DBK, 9)

        supplied_wind_pair = CourseData(AWA=0, AWS=5, STW=4, TWA=99, TWS=99)
        self.assertEqual(supplied_wind_pair.TWA, 99)
        self.assertEqual(supplied_wind_pair.TWS, 99)

        nonfinite = CourseData(AWA=float("nan"), AWS=5, STW=4)
        self.assertNotIn("AWA", nonfinite)
        self.assertNotIn("TWA", nonfinite)
        self.assertIn("AWS", nonfinite)


if __name__ == "__main__":
    unittest.main()
