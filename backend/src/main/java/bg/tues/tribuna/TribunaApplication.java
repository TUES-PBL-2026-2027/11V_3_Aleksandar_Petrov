package bg.tues.tribuna;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class TribunaApplication {

    public static void main(String[] args) {
        SpringApplication.run(TribunaApplication.class, args);
    }
}
