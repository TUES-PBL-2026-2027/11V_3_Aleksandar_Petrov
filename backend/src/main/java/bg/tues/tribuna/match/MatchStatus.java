package bg.tues.tribuna.match;

public enum MatchStatus {
    SCHEDULED,
    ON_SALE,
    FINISHED,
    CANCELLED;

    public boolean isFinal() {
        return this == FINISHED || this == CANCELLED;
    }

    public boolean canTransitionTo(MatchStatus next) {
        return switch (this) {
            case SCHEDULED -> next == ON_SALE || next == CANCELLED;
            case ON_SALE -> next == FINISHED || next == CANCELLED;
            case FINISHED, CANCELLED -> false;
        };
    }
}
