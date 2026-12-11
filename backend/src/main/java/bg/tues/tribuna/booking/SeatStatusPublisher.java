package bg.tues.tribuna.booking;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.List;
import java.util.Objects;
import java.util.concurrent.CopyOnWriteArrayList;

@Component
public class SeatStatusPublisher {

    private static final Logger log = LoggerFactory.getLogger(SeatStatusPublisher.class);

    private final List<SeatStatusObserver> observers;

    public SeatStatusPublisher(List<SeatStatusObserver> observers) {
        this.observers = new CopyOnWriteArrayList<>(observers == null ? List.of() : observers);
    }

    public void register(SeatStatusObserver observer) {
        observers.add(Objects.requireNonNull(observer, "observer must not be null"));
    }

    public void unregister(SeatStatusObserver observer) {
        observers.remove(observer);
    }

    public void publish(SeatStatusEvent event) {
        Objects.requireNonNull(event, "event must not be null");
        if (TransactionSynchronizationManager.isSynchronizationActive()
                && TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    notifyObservers(event);
                }
            });
        } else {
            notifyObservers(event);
        }
    }

    private void notifyObservers(SeatStatusEvent event) {
        for (SeatStatusObserver observer : observers) {
            try {
                observer.onSeatStatusChanged(event);
            } catch (RuntimeException ex) {
                // a transport error must never fail a booking
                log.error("Seat status observer failed for {}", event, ex);
            }
        }
    }
}
