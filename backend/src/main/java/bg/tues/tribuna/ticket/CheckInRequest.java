package bg.tues.tribuna.ticket;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CheckInRequest(@NotBlank @Size(max = Ticket.QR_CODE_MAX_LENGTH) String qrCode) {
}
