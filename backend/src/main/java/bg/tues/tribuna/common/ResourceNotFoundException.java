package bg.tues.tribuna.common;

public class ResourceNotFoundException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public ResourceNotFoundException(String message) {
        super(message);
    }

    public static ResourceNotFoundException matchNotFound(Long matchId) {
        return new ResourceNotFoundException("Match not found: " + matchId);
    }
}
