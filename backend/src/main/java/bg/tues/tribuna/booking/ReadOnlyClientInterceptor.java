package bg.tues.tribuna.booking;

import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessageType;
import org.springframework.messaging.support.ChannelInterceptor;

import java.util.regex.Pattern;

/** Clients only listen: no SEND, and SUBSCRIBE only to one match's seat feed. */
class ReadOnlyClientInterceptor implements ChannelInterceptor {

    private static final Pattern SEAT_FEED =
            Pattern.compile(WebSocketSeatStatusObserver.DESTINATION_FORMAT.formatted("[0-9]+"));

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        SimpMessageType type = SimpMessageHeaderAccessor.getMessageType(message.getHeaders());
        String destination = SimpMessageHeaderAccessor.getDestination(message.getHeaders());
        boolean forbidden = type == SimpMessageType.MESSAGE
                || type == SimpMessageType.SUBSCRIBE
                && (destination == null || !SEAT_FEED.matcher(destination).matches());
        if (forbidden) {
            throw new MessageDeliveryException("Clients may only subscribe to a match seat feed");
        }
        return message;
    }
}
