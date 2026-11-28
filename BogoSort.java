import java.util.Arrays;
import java.util.Random;

public final class BogoSort {
    private BogoSort() {}

    static boolean isSorted(int[] a) {
        for (int i = 1; i < a.length; i++) {
            if (a[i - 1] > a[i]) return false;
        }
        return true;
    }

    static void shuffle(int[] a, Random rng) {
        for (int i = a.length - 1; i > 0; i--) {
            int j = rng.nextInt(i + 1);
            int tmp = a[i];
            a[i] = a[j];
            a[j] = tmp;
        }
    }

    static long sort(int[] a, Random rng, long budget) {
        long shuffles = 0;
        while (!isSorted(a)) {
            if (shuffles >= budget) throw new IllegalStateException("shuffle budget exhausted");
            shuffle(a, rng);
            shuffles++;
        }
        return shuffles;
    }

    static long factorial(int n) {
        long r = 1;
        for (int i = 2; i <= n; i++) r *= i;
        return r;
    }

    public static void main(String[] args) {
        int maxSize = args.length > 0 ? Integer.parseInt(args[0]) : 7;
        int trials = args.length > 1 ? Integer.parseInt(args[1]) : 200;
        long seed = args.length > 2 ? Long.parseLong(args[2]) : 2026L;
        if (maxSize < 2 || maxSize > 9 || trials < 1) {
            System.err.println("usage: BogoSort [maxSize 2-9] [trials >= 1] [seed]");
            System.exit(1);
        }

        int[] fixed = {25, 32, 12, 7, 20};
        sort(fixed, new Random(seed), 5_000_000L);
        if (!Arrays.equals(fixed, new int[] {7, 12, 20, 25, 32})) {
            throw new AssertionError("self-check failed");
        }

        System.out.printf("%2s %7s %10s %10s%n", "n", "trials", "mean", "theory");
        for (int n = 2; n <= maxSize; n++) {
            Random rng = new Random(seed + n);
            long total = 0;
            for (int t = 0; t < trials; t++) {
                int[] data = new int[n];
                for (int i = 0; i < n; i++) data[i] = i;
                shuffle(data, rng);
                total += sort(data, rng, 5_000_000L);
            }
            System.out.printf("%2d %7d %10.1f %10d%n", n, trials, (double) total / trials, factorial(n) - 1);
        }
    }
}
