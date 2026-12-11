package bg.tues.tribuna.booking;

import org.junit.jupiter.api.Test;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.SimpMessageType;
import org.springframework.messaging.support.MessageBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ReadOnlyClientInterceptorTest {

    private final ReadOnlyClientInterceptor interceptor = new ReadOnlyClientInterceptor();

    @Test
    void allowsSeatFeedSubscriptionAndSessionFrames() {
        assertPasses(SimpMessageType.SUBSCRIBE, "/topic/matches/12/seats");
        assertPasses(SimpMessageType.CONNECT, null);
        assertPasses(SimpMessageType.UNSUBSCRIBE, null);
        assertPasses(SimpMessageType.DISCONNECT, null);
        assertPasses(SimpMessageType.HEARTBEAT, null);
    }

    @Test
    void rejectsSendsAndOtherSubscriptions() {
        assertRejected(SimpMessageType.MESSAGE, "/topic/matches/12/seats");
        assertRejected(SimpMessageType.MESSAGE, "/app/anything");
        assertRejected(SimpMessageType.SUBSCRIBE, "/topic/**");
        assertRejected(SimpMessageType.SUBSCRIBE, "/topic/matches/*/seats");
        assertRejected(SimpMessageType.SUBSCRIBE, "/topic/matches/12/seats/extra");
        assertRejected(SimpMessageType.SUBSCRIBE, null);
    }

    private void assertPasses(SimpMessageType type, String destination) {
        Message<byte[]> message = frame(type, destination);
        assertThat(interceptor.preSend(message, null)).isSameAs(message);
    }

    private void assertRejected(SimpMessageType type, String destination) {
        assertThatThrownBy(() -> interceptor.preSend(frame(type, destination), null))
                .isInstanceOf(MessageDeliveryException.class);
    }

    private static Message<byte[]> frame(SimpMessageType type, String destination) {
        SimpMessageHeaderAccessor headers = SimpMessageHeaderAccessor.create(type);
        if (destination != null) {
            headers.setDestination(destination);
        }
        return MessageBuilder.createMessage(new byte[0], headers.getMessageHeaders());
    }
}
