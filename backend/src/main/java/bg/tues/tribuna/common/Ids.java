package bg.tues.tribuna.common;

public final class Ids {

    private Ids() {
    }

    public static void requirePositive(Long id, String field) {
        if (id == null || id <= 0) {
            throw new DomainException(field + " must be positive");
        }
    }
}
