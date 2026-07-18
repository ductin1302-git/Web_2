package com.rainbowforest.orderservice.service;

import com.rainbowforest.orderservice.domain.SupportTicket;
import com.rainbowforest.orderservice.repository.SupportTicketRepository;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class SupportCleanupScheduler {
 private final SupportTicketRepository tickets;
 public SupportCleanupScheduler(SupportTicketRepository tickets){this.tickets=tickets;}

 @Scheduled(fixedDelay = 60 * 60 * 1000, initialDelay = 5 * 60 * 1000)
 public void deleteResolvedSupportAfter24Hours(){
  LocalDateTime cutoff=LocalDateTime.now().minusHours(24);
  List<SupportTicket> expired=tickets.findByStatusInAndUpdatedAtBefore(List.of("RESOLVED","CLOSED"),cutoff).stream()
   .filter(ticket->!"COMPLAINT".equals(ticket.getTopic()))
   .toList();
  if(!expired.isEmpty())tickets.deleteAll(expired);
 }
}
