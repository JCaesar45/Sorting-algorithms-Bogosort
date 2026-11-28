import random
import unittest

from bogo import benchmark, bogosort, is_sorted


class BogoTests(unittest.TestCase):
    def test_sorts_samples(self):
        rng = random.Random(1)
        for data in ([25, 32, 12, 7, 20], [3, 39, 48, 16, 1, 4, 29]):
            result, _ = bogosort(data, rng)
            self.assertEqual(result, sorted(data))

    def test_sorted_input_costs_nothing(self):
        _, shuffles = bogosort([1, 2, 3], random.Random(0))
        self.assertEqual(shuffles, 0)

    def test_input_is_not_mutated(self):
        data = [3, 2, 1]
        bogosort(data, random.Random(5))
        self.assertEqual(data, [3, 2, 1])

    def test_budget_is_enforced(self):
        with self.assertRaises(RuntimeError):
            bogosort(list(range(9, 0, -1)), random.Random(2), max_shuffles=3)

    def test_benchmark_is_repeatable(self):
        a, _ = benchmark(4, 20, 11)
        b, _ = benchmark(4, 20, 11)
        self.assertEqual(a, b)

    def test_is_sorted(self):
        self.assertTrue(is_sorted([]))
        self.assertFalse(is_sorted([2, 1]))


if __name__ == "__main__":
    unittest.main()
