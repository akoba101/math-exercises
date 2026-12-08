"""Exercise the HTTP interface using two unity fractions with a known sum."""
import json
import sys
from urllib.request import urlopen


def check(base):
    with urlopen(base + "/", timeout=5) as response:
        if "<html" not in response.read().decode().lower():
            raise ValueError("The home page did not return HTML")
    with urlopen(base + "/exercise?type=unity&count=2&op=%2B", timeout=5) as response:
        exercise = json.load(response)
    if (exercise["operators"] != ["+"] or len(exercise["terms"]) != 2
            or any(n != d or d <= 0 for n, d in exercise["terms"])
            or exercise["answer"] != "2"):
        raise ValueError("Expected two unity fractions with sum 2")


if __name__ == "__main__":
    check(sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000")
