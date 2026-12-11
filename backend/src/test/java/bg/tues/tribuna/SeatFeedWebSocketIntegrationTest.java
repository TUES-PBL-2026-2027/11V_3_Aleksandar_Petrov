package bg.tues.tribuna;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompFrameHandler;
import org.springframework.messaging.simp.stomp.StompHeaders;
import org.springframework.messaging.simp.stomp.StompSession;
import org.springframework.messaging.simp.stomp.StompSessionHandlerAdapter;
import org.springframework.web.socket.client.standard.StandardWebSocketClient;
import org.springframework.web.socket.messaging.WebSocketStompClient;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.lang.reflect.Type;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class SeatFeedWebSocketIntegrationTest extends IntegrationTestSupport {

    @LocalServerPort
    private int port;
    @Autowired
    private SimpMessagingTemplate messagingTemplate;
    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void anonymousSendNeverReachesASubscriberButARealHoldDoes() throws Exception {
        Long matchId = newMatchOnSale(1);
        Long seatId = seatIds(matchId).get(0);
        String feed = "/topic/matches/" + matchId + "/seats";
        BlockingQueue<JsonNode> received = new LinkedBlockingQueue<>();
        WebSocketStompClient client = new WebSocketStompClient(new StandardWebSocketClient());
        StompSession listener = connect(client, new CountDownLatch(1));
        try {
            listener.subscribe(feed, new StompFrameHandler() {
                @Override
                public Type getPayloadType(StompHeaders headers) {
                    return byte[].class;
                }

                @Override
                public void handleFrame(StompHeaders headers, Object payload) {
                    received.add(parse((byte[]) payload));
                }
            });
            awaitSubscription(feed, received);

            CountDownLatch rejected = new CountDownLatch(1);
            connect(client, rejected).send(feed, "{\"forged\":true}".getBytes(StandardCharsets.UTF_8));
            // gives the server time to handle the SEND before the hold below
            rejected.await(2, TimeUnit.SECONDS);
            bookingService.holdSeat(matchId, seatId, newFan().getId());

            JsonNode event;
            do {
                event = received.poll(TIMEOUT_SECONDS, TimeUnit.SECONDS);
                assertThat(event).isNotNull();
                assertThat(event.has("forged")).isFalse();
            } while (event.has("probe"));
            assertThat(event.get("status").asText()).isEqualTo("HELD");
            assertThat(event.get("matchSeatId").asLong()).isEqualTo(seatId);
        } finally {
            listener.disconnect();
            client.stop();
        }
    }

    // the simple broker sends no receipt for SUBSCRIBE, so probe until something arrives
    private void awaitSubscription(String feed, BlockingQueue<JsonNode> received) throws InterruptedException {
        for (int attempt = 0; attempt < 100; attempt++) {
            messagingTemplate.convertAndSend(feed, Map.of("probe", true));
            if (received.poll(100, TimeUnit.MILLISECONDS) != null) {
                return;
            }
        }
        throw new AssertionError("Subscription never became active");
    }

    private StompSession connect(WebSocketStompClient client, CountDownLatch closed) throws Exception {
        return client.connectAsync("ws://localhost:" + port + "/ws", new StompSessionHandlerAdapter() {
            @Override
            public void handleFrame(StompHeaders headers, Object payload) {
                closed.countDown();
            }

            @Override
            public void handleTransportError(StompSession session, Throwable exception) {
                closed.countDown();
            }
        }).get(TIMEOUT_SECONDS, TimeUnit.SECONDS);
    }

    private JsonNode parse(byte[] payload) {
        try {
            return objectMapper.readTree(payload);
        } catch (IOException ex) {
            throw new UncheckedIOException(ex);
        }
    }
}
