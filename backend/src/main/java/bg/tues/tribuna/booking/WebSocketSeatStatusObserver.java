package bg.tues.tribuna.booking;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

@Component
public class WebSocketSeatStatusObserver implements SeatStatusObserver {

    static final String DESTINATION_FORMAT = "/topic/matches/%s/seats";

    private final SimpMessagingTemplate messagingTemplate;

    public WebSocketSeatStatusObserver(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @Override
    public void onSeatStatusChanged(SeatStatusEvent event) {
        String destination = DESTINATION_FORMAT.formatted(event.matchId());
        messagingTemplate.convertAndSend(destination, event);
    }
}
