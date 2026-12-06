# vim: ts=2 sw=2 et ai
###############################################################################
# Copyright (c) 2024 KD Schmidt kdschmidt@bluewin.ch
#
#  Permission is hereby granted, free of charge, to any person obtaining a
#  copy of this software and associated documentation files (the "Software"),
#  to deal in the Software without restriction, including without limitation
#  the rights to use, copy, modify, merge, publish, distribute, sublicense,
#  and/or sell copies of the Software, and to permit persons to whom the
#  Software is furnished to do so, subject to the following conditions:
#
#  The above copyright notice and this permission notice shall be included
#  in all copies or substantial portions of the Software.
#
#  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
#  OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
#  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL
#  THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
#  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
#  FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
#  DEALINGS IN THE SOFTWARE.
#
#  parts from this software (geomag) are taken from https://github.com/cmweiss/geomag
###############################################################################
import importlib
import json
import os
import shutil
import sys
import traceback
from builtins import print as builtin_print
from datetime import datetime
from math import copysign, cos, degrees, expm1, isfinite, radians, sqrt
from time import monotonic, sleep
from typing import Any

sys.path.insert(0, os.path.dirname(__file__))

from course_data import CourseData, add_polar, to180, to360, toCart, toPol  # noqa: E402, RUF100

rich_print: Any
try:
    from rich import print as rich_print
except ImportError:
    rich_print = builtin_print

DEV = os.getenv("DEV", "").lower() in {"1", "true", "on", "yes"}
log = rich_print if DEV else lambda *a: None


def exception(e):
    log(e, traceback.format_exc())
    raise e


numpy: Any = None
try:
    numpy = importlib.import_module("numpy")
except ImportError:
    numpy = None

scipy: Any = None
try:
    scipy = importlib.import_module("scipy")
    importlib.import_module("scipy.interpolate")
    importlib.import_module("scipy.optimize")
except ImportError:
    scipy = None

hasnumpy = numpy is not None and scipy is not None

try:
    from avnav_worker import AVNWorker
    from avnrouter import AVNRouter
except ImportError:
    AVNWorker = None
    AVNRouter = None

# https://www.ncei.noaa.gov/products/world-magnetic-model
geomag: Any = None
try:
    geomag = importlib.import_module("geomag")
except ImportError:
    sys.path.insert(0, os.path.join(os.path.dirname(__file__), "lib"))
    try:
        geomag = importlib.import_module("geomag")
    except ImportError:
        geomag = None

__version__ = "dev"
SOURCE = "Sail_Instrument"
KNOTS = 1.94384  # knots per m/s
MPS = 1 / KNOTS
POLAR_FILE = "polar_file"
PATH_PREFIX = "gps.sail_instrument."
SMOOTHING_AW = "smoothing_aw"
SMOOTHING_TW = "smoothing_tw"
SMOOTHING_SD = "smoothing_sd"
SMOOTHING_COG = "smoothing_cog"
SMOOTHING_CTW = "smoothing_ctw"
SMOOTHING_HDT = "smoothing_hdt"
GROUND_WIND = "ground_wind"
FALLBACK = "allow_fallback"
TACK_ANGLE = "tack_angle"
GYBE_ANGLE = "gybe_angle"
CALC_VMC = "calc_vmc"
LEEWAY_FACTOR = "lee_factor"
POLAR_FACTOR = "polar_factor"
LAYLINES_FROM_POLAR = "laylines_polar"
LAYLINES_WITH_CURENT = "laylines_current"
LAYLINES_LEEWAY = "laylines_leeway"
SHOW_POLAR = "show_polar"
PERIOD = "period"
WMM_FILE = "wmm_file"
WMM_PERIOD = "wmm_period"
WRITE = "nmea_write"
NMEA_FILTER = "nmea_filter"
PRIORITY = "nmea_priority"
TALKER_ID = "nmea_id"
DECODE = "nmea_decode"
DEPTH_OF_TRANSDUCER = "depth_transducer"
DRAUGHT = "draught"
VMIN = "vmin"
HIST_MAX_AGE = "hist_max_age"

INPUT_FIELDS = {
    "TME": "gps.time",
    "LAT": "gps.lat",
    "LON": "gps.lon",
    "COG": "gps.track",
    "SOG": "gps.speed",
    "HDC": "gps.headingCompass",
    "DEV": "gps.magDeviation",
    "HDM": "gps.headingMag",
    "VAR": "gps.magVariation",
    "HDT": "gps.headingTrue",
    "STW": "gps.waterSpeed",
    "SET": "gps.currentSet",
    "DFT": "gps.currentDrift",
    "AWA": "gps.windAngle",
    "AWS": "gps.windSpeed",
    "TWA": "gps.trueWindAngle",
    "TWS": "gps.trueWindSpeed",
    "TWD": "gps.trueWindDirection",
    "GWA": "gps.groundWindAngle",
    "GWS": "gps.groundWindSpeed",
    "GWD": "gps.groundWindDirection",
    "LEE": "gps.leewayAngle",
    "HEL": "gps.heelAngle",
    "HEL1": "gps.transducers.ROLL",
    "HEL2": "gps.signalk.navigation.attitude.roll",
    "DBS": "gps.depthBelowWaterline",
    "DBT": "gps.depthBelowTransducer",
    "DBK": "gps.depthBelowKeel",
    "BRG": "gps.wp.course",
}

NMEA_SENTENCES = {
    # https://gpsd.gitlab.io/gpsd/NMEA.html
    "SETF,DFTF": "${ID}VDR,{data.SETF:.1f},T,,,{data.DFTF*KNOTS:.1f},N",  # set and drift
    "HDM": "${ID}HDM,{data.HDM:.1f},M",  # magnetic heading
    "HDT": "${ID}HDT,{data.HDT:.1f},T",  # true heading
    "HDC,DEV,VAR": "${ID}HDG,{data.HDC:.1f},{abs(data.DEV):.1f},{'E' if data.DEV>=0 else 'W'},{abs(data.VAR):.1f},{'E' if data.VAR>=0 else 'W'}",
    "HDT,HDM,STW": "${ID}VHW,{data.HDT:.1f},T,{data.HDM:.1f},M,{data.STW*KNOTS:.1f},N,,",
    "TWDF,TWSF": "${ID}MWD,{to360(data.TWDF):.1f},T,,,{data.TWSF*KNOTS:.1f},N,,",  # true wind direction and speed
    "TWAF,TWSF": "${ID}MWV,{to360(data.TWAF):.1f},T,{data.TWSF*KNOTS:.1f},N,A",  # true wind angle and speed
    "AWAF,AWSF": "${ID}MWV,{to360(data.AWAF):.1f},R,{data.AWSF*KNOTS:.1f},N,A",  # apparent wind angle and speed
    "DBS": "${ID}DBS,,,{data.DBS:.1f},M,,",  # depth below surface
    "DBT": "${ID}DBT,,,{data.DBT:.1f},M,,",  # depth below transducer
    "DBK": "${ID}DBK,,,{data.DBK:.1f},M,,",  # depth below keel
    "DBT,DOT": "${ID}DPT,{data.DBK:.1f},{data.DOT:.1f},,",  # depth of transducer and offset
}

CONFIG = [
    {
        "name": PERIOD,
        "description": "compute period (s)",
        "type": "NUMBER",
        "default": 1,
        "rangeOrList": [1, 20],
    },
    {
        "name": SMOOTHING_AW,
        "description": "exponential smoothing time (s) for apparent wind",
        "default": "15",
        "type": "NUMBER",
        "rangeOrList": [1, 600],
    },
    {
        "name": SMOOTHING_TW,
        "description": "exponential smoothing time (s) for true wind",
        "default": "300",
        "type": "NUMBER",
        "rangeOrList": [1, 600],
    },
    {
        "name": SMOOTHING_SD,
        "description": "exponential smoothing time (s) for set/drift",
        "default": "600",
        "type": "NUMBER",
        "rangeOrList": [1, 600],
    },
    {
        "name": SMOOTHING_COG,
        "description": "exponential smoothing time (s) for COG/SOG",
        "default": "10",
        "type": "NUMBER",
        "rangeOrList": [1, 600],
    },
    {
        "name": SMOOTHING_CTW,
        "description": "exponential smoothing time (s) for CTW/STW",
        "default": "10",
        "type": "NUMBER",
        "rangeOrList": [1, 600],
    },
    {
        "name": SMOOTHING_HDT,
        "description": "exponential smoothing time (s) for HDT/STW",
        "default": "5",
        "type": "NUMBER",
        "rangeOrList": [1, 600],
    },
    {
        "name": HIST_MAX_AGE,
        "description": "how much historic values to keep, max age (s)",
        "default": "3600",
        "type": "NUMBER",
        "rangeOrList": [0, 3600],
    },
    {
        "name": FALLBACK,
        "description": "allow fallback to HDT=COG, STW=SOG",
        "default": "True",
        "type": "BOOLEAN",
    },
    {
        "name": CALC_VMC,
        "description": "perform calculation of optimal TWA for maximum VMC",
        "default": "False",
        "type": "BOOLEAN",
    },
    {
        "name": LAYLINES_FROM_POLAR,
        "description": "calculate laylines from polar speed, not from beat/run angle table",
        "default": "False",
        "type": "BOOLEAN",
    },
    {
        "name": LAYLINES_WITH_CURENT,
        "description": "correct laylines for current and leeway (laylines over ground) with current data is present",
        "default": "False",
        "type": "BOOLEAN",
    },
    {
        "name": LAYLINES_LEEWAY,
        "description": "assumed upwind and downwind leeway used in layline calculation of corrected laylines",
        "default": "0,0",
        "type": "STRING",
    },
    {
        "name": SHOW_POLAR,
        "description": "compute and display normalized polar diagram in the widget",
        "default": "True",
        "type": "BOOLEAN",
    },
    {
        "name": TACK_ANGLE,
        "description": "tack angle, if >0 use this fixed angle instead of calculating from polar data",
        "default": "0",
        "type": "NUMBER",
        "rangeOrList": [0, 180],
    },
    {
        "name": GYBE_ANGLE,
        "description": "gybe angle, if >0 use this fixed angle instead of calculating from polar data",
        "default": "0",
        "type": "NUMBER",
        "rangeOrList": [0, 180],
    },
    {
        "name": GROUND_WIND,
        "description": "manually entered ground wind for testing, enter as 'direction,speed', is used if no other wind data is present",
        "default": "",
        "type": "STRING",
    },
    {
        "name": LEEWAY_FACTOR,
        "description": "leeway factor LEF, if >0 leeway angle is estimated as LEF * HEL / STW^2",
        "default": "10",
        "type": "FLOAT",
        "rangeOrList": [0, 100],
    },
    {
        "name": POLAR_FACTOR,
        "description": "polar speed correction factor",
        "default": "1",
        "type": "FLOAT",
        "rangeOrList": [0, 10],
    },
    {
        "name": POLAR_FILE,
        "description": "filename of the polar data file in user/viewer folder",
        "default": "polar.json",
        "type": "STRING",
    },
    {
        "name": WMM_FILE,
        "description": "file with WMM-coefficents for magnetic variation",
        "default": "WMM2025.COF",
    },
    {
        "name": WMM_PERIOD,
        "description": "period (s) to recompute magnetic variation",
        "type": "NUMBER",
        "default": 600,
        "rangeOrList": [0, 3600],
    },
    {
        "name": DEPTH_OF_TRANSDUCER,
        "description": "depth of transducer (m) (negative=disabled)",
        "type": "FLOAT",
        "default": -1,
        "rangeOrList": [-1, 10],
    },
    {
        "name": DRAUGHT,
        "description": "draught (m) (negative=disabled)",
        "type": "FLOAT",
        "default": -1,
        "rangeOrList": [-1, 10],
    },
    {
        "name": WRITE,
        "description": "write NMEA sentences (sent to outputs and parsed by AvNav)",
        "type": "BOOLEAN",
        "default": "False",
    },
    {
        "name": NMEA_FILTER,
        "description": "filter for NMEA sentences to be sent",
        "default": "",
    },
    {
        "name": PRIORITY,
        "description": "NMEA source priority",
        "type": "NUMBER",
        "default": 10,
        "rangeOrList": [0, 100],
    },
    {
        "name": TALKER_ID,
        "description": "NMEA talker ID for emitted sentences",
        "type": "STRING",
        "default": "SI",
    },
    {
        "name": DECODE,
        "description": "decode own NMEA sentences",
        "type": "BOOLEAN",
        "default": "True",
    },
    {
        "name": VMIN,
        "description": "minimal speed (knots) needed to show tide vector or COG marker",
        "type": "FLOAT",
        "default": 0.2,
        "rangeOrList": [0, 10],
    },
]


def slist(values):
    return ",".join(map(str, sorted(values)))


class NMEAfilter:
    def __init__(self, filterstr):
        self.tests = []
        for f in filterstr.strip().split(","):
            f = f.strip().replace("$", "").replace("!", "")
            if f:
                self.tests.append(f.upper())
        # print(self.tests)

    def __call__(self, sentence):
        if len(sentence) < 6:
            return
        s = sentence[1:6].upper()
        # print(s)
        for t in self.tests:
            result = "^" not in t
            p = t.replace("^", "")
            # print(t, p, result)
            # print(len(p), s[1:3], s[3:6], s[1:6])
            if len(p) == 2 and s[0:2] == p:
                return result
            if len(p) == 3 and s[2:5] == p:
                return result
            if len(p) == 5 and s[0:5] == p:
                return result
        return all("^" in t for t in self.tests)

    def filter(self, sentences):
        return list(filter(self, sentences))


class Plugin:
    @classmethod
    def pluginInfo(cls):
        return {
            "description": "sail instrument calculating and displaying, true/apparent wind, tide, laylines, ...",
            "version": __version__,
            "config": CONFIG,
            "data": [
                {
                    "path": PATH_PREFIX + "*",
                    "description": "sail instrument data",
                },
            ],
        }

    def get_file(self, filename):
        fn = os.path.join(self.api.getDataDir(), "user", "viewer", filename)

        if not os.path.isfile(fn):
            source = os.path.join(os.path.dirname(__file__), filename)
            shutil.copyfile(source, fn)

        return fn

    def __init__(self, api):
        self.api = api
        self.api.registerEditableParameters(CONFIG, self.changeParam)
        # self.api.registerRestart(self.stop)
        self.api.registerRequestHandler(self.handleApiRequest)
        self.saveAllConfig()
        log(self.api.getBaseUrl())

    # def stop(self):
    # pass

    def handleApiRequest(self, url, handler, args):
        log(url, args)
        if url == "history":
            tmin = int(args.get("tmin", [0])[0])
            history = self.history
            if tmin:
                history = [e for e in history if e["TME"] > tmin]
            return {"data": history}

    def add2history(self, data, interval=1):
        maxage = self.config[HIST_MAX_AGE]
        if not maxage:
            return
        if "TME" not in data:
            return
        time = data.TME
        if self.history and time - self.history[-1]["TME"] < interval:
            return
        data = {
            k: float(f"{v:.7g}") if v < 1e6 else float(v)
            for k, v in data
            if isinstance(v, (int, float))
        }
        self.history.append(data)
        tmin = time - maxage
        while self.history and self.history[0]["TME"] < tmin:
            self.history.pop(0)

    def getConfigValue(self, name):
        defaults = self.pluginInfo()["config"]
        for cf in defaults:
            if cf["name"] == name:
                return self.api.getConfigValue(name, cf.get("default"))
        return self.api.getConfigValue(name)

    def saveAllConfig(self):
        d = {}
        defaults = self.pluginInfo()["config"]
        for cf in defaults:
            v = self.getConfigValue(cf.get("name"))
            d.update({cf.get("name"): v})
        self.api.saveConfigValues(d)

    def changeConfig(self, newValues):
        self.api.saveConfigValues(newValues)

    def changeParam(self, param):
        self.api.saveConfigValues(param)
        self.read_config()

    def read_config(self):
        config = {}
        for c in CONFIG:
            name = c["name"]
            TYPES = {"FLOAT": float, "NUMBER": int, "BOOLEAN": lambda s: s == "True"}
            value = self.getConfigValue(name)
            value = TYPES.get(c.get("type"), str)(value)
            config[name] = value
        # log("config", config)
        assert config[PERIOD] > 0
        assert config[PRIORITY] > 0
        assert len(config[TALKER_ID]) == 2
        self.config = config

        try:
            self.polar = Polar(self.get_file(config[POLAR_FILE]))
        except (OSError, ValueError):
            self.polar = None

        self.variation_model = None

    def readValue(self, path):
        "prevents reading values that we self have calculated"
        a = self.api.getSingleValue(path, includeInfo=True)
        # if a: log(path, a.value, a.source, a.priority / 10)
        if a is not None and SOURCE not in a.source:
            return a.value

    def writeValue(self, data, key, path):
        "do not overwrite existing values"
        if key not in data:
            return
        a = self.api.getSingleValue(path, includeInfo=True)
        if a is None or SOURCE in a.source:
            self.api.addData(path, data[key], source=SOURCE)

    def mag_variation(self, lat, lon):
        if not self.variation_model:
            try:
                self.variation = None
                self.variation_time = 0
                assert self.config[WMM_PERIOD] > 0
                filename = self.config[WMM_FILE]
                if "/" not in filename:
                    filename = os.path.join(
                        os.path.dirname(__file__) + "/lib", filename
                    )
                self.variation_model = geomag.GeoMag(filename)
            except (OSError, ValueError, IndexError, AssertionError, AttributeError) as x:
                self.msgs.append(f"WMM error {x}")
                return
        if (
            self.variation is None
            or monotonic() - self.variation_time > self.config[WMM_PERIOD]
        ):
            self.variation = self.variation_model.GeoMag(lat, lon).dec
            self.variation_time = monotonic()
        return self.variation

    def manual_wind(self):
        w = self.config[GROUND_WIND]
        if w:  # manually entered wind data
            wd, ws = list(map(float, w.split(",")))
            ws *= MPS
            return wd, ws

    def smoothing_factor(self, phi):
        dt = self.config[PERIOD]
        tau = self.config[
            SMOOTHING_TW
            if phi.startswith("TW")
            else SMOOTHING_AW
            if phi.startswith("AW")
            else SMOOTHING_SD
            if phi == "SET"
            else SMOOTHING_COG
            if phi == "COG"
            else SMOOTHING_CTW
            if phi == "CTW"
            else SMOOTHING_HDT
            if phi == "HDT"
            else None
        ]
        if tau <= 0:
            return 1
        return -expm1(-dt / tau)

    def smooth(self, data, phi, rad):
        if not hasattr(self, "filtered"):
            self.filtered = {}
        filtered = self.filtered
        if any(v not in data for v in (phi, rad)):
            return
        k = phi + rad
        p, r = data[phi], data[rad]
        w = toCart((p, r))
        a = self.smoothing_factor(phi)
        if k in filtered and all(map(isfinite, filtered[k])):
            assert 0 <= a <= 1
            v = filtered[k]
            filtered[k] = [(1 - a) * v[i] + a * w[i] for i in (0, 1)]
        else:
            filtered[k] = w
        p, r = toPol(filtered[k])
        data[phi + "F"] = to180(p) if phi[-1] == "A" else p
        data[rad + "F"] = r

        if phi == "TWD":
            v = filtered.get("TWDS")
            if not v or not isfinite(v):
                filtered["TWDS"] = 0
            v = filtered["TWDS"]
            delta = data[phi] - data["TWDF"]
            a = self.smoothing_factor(phi)
            v = filtered["TWDS"] = (1 - a) * v + a * delta**2
            data["TWDS"] = sqrt(v)

    def run(self):
        sleep(1)
        while not self.api.shouldStopMainThread():
            try:
                self.loop()
            except Exception as x:  # noqa: BLE001 - report and re-raise any worker-cycle failure
                self.api.error(f"{x}")
                self.api.setStatus("ERROR", f"{x} ")
                exception(x)
                sleep(5)

    def loop(self):
        self.read_config()
        self.api.setStatus("STARTED", "starting")
        nmea_filter = NMEAfilter(self.config[NMEA_FILTER])
        self.history = []
        while not self.api.shouldStopMainThread():
            self.msgs = []
            data = {k: self.readValue(p) for k, p in INPUT_FIELDS.items()}
            data["HEL"] = (
                data["HEL"]
                or data["HEL1"]
                or (degrees(data["HEL2"]) if data.get("HEL2") is not None else None)
            )
            if data["TME"]:
                data["TME"] = datetime.fromisoformat(data["TME"]).timestamp()
            present = {k for k in data if data[k] is not None}

            data["LEF"] = self.config[LEEWAY_FACTOR] / KNOTS**2

            if data["VAR"] is None and all(
                data.get(k) is not None for k in ("LAT", "LON")
            ):
                data["VAR"] = self.mag_variation(data["LAT"], data["LON"])
                self.msgs.append("variation from WMM")

            if self.config[FALLBACK]:
                if data["HDT"] is None and any(
                    data.get(k) is None for k in ("HDM", "VAR")
                ):
                    data["HDT"] = data["COG"]
                    self.msgs.append("fallback HDT=COG")
                if data["STW"] is None:
                    data["STW"] = data["SOG"]
                    self.msgs.append("fallback STW=SOG")

            if data["DEV"] is None:
                data["DEV"] = 0

            if all(data.get(k) is None for k in ("AWA", "AWS", "TWA", "TWS", "TWD")):
                data["GWD"], data["GWS"] = self.manual_wind() or (None, None)
                if all(data.get(k) is not None for k in ("GWD", "GWS")):
                    if data["COG"] is None and (data["SOG"] or 0) < self.config[VMIN]:
                        data["COG"], data["SOG"] = (
                            0,
                            0,
                        )  # allow to compute TW w/o COG if not moving
                    self.msgs.append("manually entered wind")

            if data["HEL"] is not None:
                self.msgs.append("leeway estimation")

            dot = self.config[DEPTH_OF_TRANSDUCER]
            draught = self.config[DRAUGHT]
            data["DOT"] = dot if dot >= 0 else None
            data["DRT"] = draught if draught >= 0 else None
            data["BRG"] = bearing_to_waypoint()

            data = {
                k: (to180(v) if k.endswith("A") and v else v)
                for k, v in data.items()
                if len(k) == 3
            }

            data = CourseData(**data)  # compute missing values

            self.smooth(data, "AWD", "AWS")
            data["AWAF"] = (
                to360(data["AWDF"] - data["HDT"]) if data.has("AWDF", "HDT") else None
            )
            self.smooth(data, "TWD", "TWS")
            data["TWAF"] = (
                to180(data["TWDF"] - data["HDT"]) if data.has("TWDF", "HDT") else None
            )
            self.smooth(data, "SET", "DFT")
            self.smooth(data, "COG", "SOG")
            self.smooth(data, "HDT", "STW")
            self.smooth(data, "CTW", "STW")
            for k in ("AWS", "TWS", "DFT"):
                if k not in data:
                    data[k + "F"] = 0
                    self.msgs.append("no " + k)

            self.laylines(data)

            calculated = {k for k in data.keys() if data[k] is not None}  # noqa: SIM118
            calculated -= present

            data.VMIN = self.config[VMIN]
            # for k in ("COG","SOG","HDT","STW"):
            #     if data.misses(k): data[k] = -1 # explicitly mark as undefined, workaround for https://github.com/wellenvogel/avnav/issues/347

            self.add2history(data)

            for k in data.keys():  # noqa: SIM118 - CourseData iterates over key/value pairs
                # log(f"{k:4} {data[k]:8.3f}")
                self.writeValue(data, k, PATH_PREFIX + k)

            sending = set()
            nmea_write = self.config[WRITE]
            nmea_priority = self.config[PRIORITY]
            talker_id = self.config[TALKER_ID]
            if nmea_write:
                for f, s in NMEA_SENTENCES.items():
                    if any(k in calculated for k in f.split(",")) and data.has(
                        *f.split(",")
                    ):
                        s = eval(
                            f'f"{s}"',
                            {
                                "ID": talker_id,
                                "data": data,
                                "KNOTS": KNOTS,
                                "to360": to360,
                            },
                        )
                        if nmea_filter(s):
                            # log(">", s)
                            self.api.addNMEA(
                                s,
                                source=SOURCE,
                                addCheckSum=True,
                                omitDecode=not self.config[DECODE],
                                sourcePriority=nmea_priority,
                            )
                            sending.add(s[3:6])
                    elif not data.has(*f.split(",")):
                        self.api.debug(
                            " Cannot send NMEA_SENTENCE $%s[%s] because missing: %s",
                            s[5:8],
                            f,
                            {j for j in f.split(",") if data[j] is None},
                        )

            self.api.setStatus(
                "NMEA",
                f"input:{slist(present)} output:{slist(calculated)} NMEA:{slist(sending)} history:{len(self.history)} {', '.join(self.msgs)}",
            )

            sleep(self.config[PERIOD])

    def laylines(self, data):
        try:
            twa, tws, twd = data.TWAF, data.TWSF, data.TWDF
            if any(v is None for v in (twa, tws, twd)):
                return

            brg = data["BRG"]
            if brg:
                upwind = abs(to180(brg - twd)) < 90
            else:
                upwind = abs(twa) < 90

            tack_angle = self.config[TACK_ANGLE]
            assert 0 <= tack_angle < 180
            gybe_angle = self.config[GYBE_ANGLE]
            assert 0 <= gybe_angle < 180

            # data.VMCA, data.VMCB = -1, -1
            # data.VPOL, data.POLAR = 0, 0

            data.LLSV = data.LLPV = data.STWF  # velocities on laylines

            fixed_laylines = False
            if upwind and tack_angle or not upwind and gybe_angle:
                data.LAY = (tack_angle / 2) if upwind else (180 - gybe_angle / 2)
                data.LLS, data.LLP = (
                    to360(twd - data.LAY),
                    to360(twd + data.LAY),
                )  # absolute layline directions
                fixed_laylines = True
                self.msgs.append("fixed laylines")
                # return
            else:
                if not self.polar:
                    return

                if self.config[LAYLINES_FROM_POLAR] or not self.polar.has_angle(upwind):
                    data.LAY = abs(
                        to180(self.polar.vmc_angle(0, tws, 0 if upwind else 180))
                    )
                    self.msgs.append("laylines from polar")
                else:
                    data.LAY = self.polar.angle(tws, upwind)
                    self.msgs.append("laylines from table")

            leeway = list(map(float, self.config[LAYLINES_LEEWAY].split(",")))[
                0 if upwind else 1
            ]
            data.LLS, data.LLP = (
                to360(twd - data.LAY - leeway),
                to360(twd + data.LAY + leeway),
            )  # absolute layline directions incl. leeway

            if self.config[LAYLINES_WITH_CURENT] and data.has(
                "SETF", "DFTF", "LAY"
            ):  # laylines over ground
                data.LLS, data.LLSV = add_polar(
                    (data.SETF, data.DFTF), (data.LLS, data.LLSV)
                )  # stbd layline incl. current
                data.LLP, data.LLPV = add_polar(
                    (data.SETF, data.DFTF), (data.LLP, data.LLPV)
                )  # port layline incl. current
                self.msgs.append("laylines over ground")

            if fixed_laylines:
                return

            if not hasnumpy:
                self.msgs.append("numpy/scipy not available")
                return

            data.VPOL = self.config[POLAR_FACTOR] * self.polar.value(twa, tws)
            if data.has("VPOL", "STW"):
                data.VPP = 100 * data.STW / data.VPOL
            self.msgs.append("calculate VPOL")

            if self.config[SHOW_POLAR]:
                values = numpy.array(
                    [self.polar.value(a, tws) for a in numpy.linspace(0, 180, 36)]
                )
                values /= max(1, values.max())
                data.POLAR = ",".join([f"{v:.2f}" for v in values])
                self.msgs.append("show polar")

            if brg and self.config[CALC_VMC]:
                data.VMCA = self.polar.vmc_angle(twd, tws, brg)
                if upwind and abs(to180(brg - twd)) < data.LAY:
                    data.VMCB = self.polar.vmc_angle(twd, tws, brg, -1)
                self.msgs.append("VMC angles")

        except Exception as x:  # noqa: BLE001 - isolate invalid optional polar calculations
            self.api.error(f"laylines error: {x}")
            self.msgs.append(f"laylines error: {x}")


def bearing_to_waypoint():
    if AVNWorker is None or AVNRouter is None:
        return
    try:
        router = AVNWorker.findHandlerByName(AVNRouter.getConfigName())
        if router is None:
            return
        wpData = router.getWpData()
        if wpData is None or not wpData.validData:
            return
        return wpData.dstBearing
    except Exception as x:  # noqa: BLE001 - waypoint data is optional and router-dependent
        log(x)
        return


class Polar:
    def __init__(self, filename):
        with open(filename) as f:
            self.data = json.load(f)
        self.spl = None

    def has_angle(self, upwind):
        return ("beat_angle" if upwind else "run_angle") in self.data

    def angle(self, tws, upwind):
        angle = self.data["beat_angle" if upwind else "run_angle"]
        return numpy.interp(tws * KNOTS, self.data["TWS"], angle)

    def value(self, twa, tws):
        """
        get the 2d interpolated value
        @param twa: TrueWindAngle in degrees
        @param tws: TrueWindSpeed in m/s
        @return: 2d interpolated speed through water in m/s
        """

        if not self.spl:
            val = "STW"
            try:
                interp2d = scipy.interpolate.RectBivariateSpline
                kw = {"kx": 1, "ky": min(1, len(self.data["TWS"]) - 1)}
            except AttributeError:
                interp2d = scipy.interpolate.interp2d
                kw = {}
            self.spl = interp2d(
                self.data["TWA"], self.data["TWS"], self.data[val], **kw
            )

        return float(self.spl(abs(to180(twa)), tws * KNOTS).item()) * MPS

    def vmc_angle(self, twd, tws, brg, s=1):
        """
        get the course for highest VMC
        @param twd: TrueWindDirection in degrees
        @param tws: TrueWindSpeed in m/s
        @param brg: Bearing to waypoint in degrees
        @return: course for highest VMC in degrees relative to twd
        """

        brg_twd = to180(brg - twd)  # BRG from wind

        def vmc(twa):
            # negative sign for minimizer
            return -self.value(twa, tws) * cos(radians(s * twa - abs(brg_twd)))

        res = scipy.optimize.minimize_scalar(vmc, bounds=(0, 180), method="bounded")

        if res.success:
            return to360(twd + s * copysign(res.x, brg_twd))
