package bg.tues.tribuna.booking;

public interface SeatStatusObserver {

    void onSeatStatusChanged(SeatStatusEvent event);
}
