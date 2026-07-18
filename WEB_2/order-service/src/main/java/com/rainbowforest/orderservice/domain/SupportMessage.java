package com.rainbowforest.orderservice.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "support_messages")
public class SupportMessage {
 @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
 @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "ticket_id", nullable = false) @JsonIgnore private SupportTicket ticket;
 private String senderType = "CUSTOMER";
 private String senderName;
 @Column(length = 10000, nullable = false) private String message;
 private LocalDateTime createdAt = LocalDateTime.now();
 private boolean readByCustomer = false;
 private boolean readByAdmin = false;

 public Long getId(){return id;} public void setId(Long v){id=v;}
 public SupportTicket getTicket(){return ticket;} public void setTicket(SupportTicket v){ticket=v;}
 public String getSenderType(){return senderType;} public void setSenderType(String v){senderType=v;}
 public String getSenderName(){return senderName;} public void setSenderName(String v){senderName=v;}
 public String getMessage(){return message;} public void setMessage(String v){message=v;}
 public LocalDateTime getCreatedAt(){return createdAt;} public void setCreatedAt(LocalDateTime v){createdAt=v;}
 public boolean isReadByCustomer(){return readByCustomer;} public void setReadByCustomer(boolean v){readByCustomer=v;}
 public boolean isReadByAdmin(){return readByAdmin;} public void setReadByAdmin(boolean v){readByAdmin=v;}
}
