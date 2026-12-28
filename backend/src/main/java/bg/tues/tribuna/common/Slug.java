package bg.tues.tribuna.common;

/** Readable key of a club or a stadium, used in urls and in the starting catalog. */
public final class Slug {

    public static final String PATTERN = "[A-Za-z0-9-]+";
    public static final int MAX_LENGTH = 80;

    private Slug() {
    }
}
