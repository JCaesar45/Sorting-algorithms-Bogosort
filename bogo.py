import argparse
import math
import random
import statistics
import sys
import time


def is_sorted(values):
    return all(values[i - 1] <= values[i] for i in range(1, len(values)))


def bogosort(values, rng, max_shuffles=5_000_000):
    work = list(values)
    shuffles = 0
    while not is_sorted(work):
        if shuffles >= max_shuffles:
            raise RuntimeError("shuffle budget exhausted")
        rng.shuffle(work)
        shuffles += 1
    return work, shuffles


def benchmark(size, trials, seed):
    rng = random.Random(seed)
    counts = []
    started = time.perf_counter()
    for _ in range(trials):
        data = list(range(size))
        rng.shuffle(data)
        result, shuffles = bogosort(data, rng)
        assert result == sorted(data)
        counts.append(shuffles)
    return counts, time.perf_counter() - started


def main(argv=None):
    parser = argparse.ArgumentParser(description="Measure how long bogosort really takes.")
    parser.add_argument("--max-size", type=int, default=7)
    parser.add_argument("--trials", type=int, default=200)
    parser.add_argument("--seed", type=int, default=2026)
    args = parser.parse_args(argv)

    if not 2 <= args.max_size <= 9 or args.trials < 1:
        parser.error("max-size must be 2 to 9 and trials must be at least 1")

    print(f"{'n':>2} {'trials':>7} {'mean':>10} {'median':>9} {'max':>9} {'theory':>10} {'secs':>7}")
    for n in range(2, args.max_size + 1):
        counts, secs = benchmark(n, args.trials, args.seed + n)
        theory = math.factorial(n) - 1
        print(
            f"{n:>2} {args.trials:>7} {statistics.mean(counts):>10.1f} "
            f"{statistics.median(counts):>9.1f} {max(counts):>9} {theory:>10} {secs:>7.2f}"
        )
    return 0


if __name__ == "__main__":
    sys.exit(main())
