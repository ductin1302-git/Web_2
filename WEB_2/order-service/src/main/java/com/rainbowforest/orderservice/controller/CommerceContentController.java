package com.rainbowforest.orderservice.controller;

import com.rainbowforest.orderservice.domain.*;
import com.rainbowforest.orderservice.feignclient.UserClient;
import com.rainbowforest.orderservice.repository.*;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.*;
import java.time.LocalDateTime;
import java.util.*;

@RestController
public class CommerceContentController {
 private final VoucherRepository vouchers; private final UserSavedVoucherRepository savedVouchers; private final BannerRepository banners; private final SupportTicketRepository tickets; private final SupportMessageRepository messages; private final OrderRepository orders; private final NewsArticleRepository news; private final UserClient userClient;
 public CommerceContentController(VoucherRepository v,UserSavedVoucherRepository sv,BannerRepository b,SupportTicketRepository t,SupportMessageRepository m,OrderRepository o,NewsArticleRepository n,UserClient uc){vouchers=v;savedVouchers=sv;banners=b;tickets=t;messages=m;orders=o;news=n;userClient=uc;}

 @GetMapping("/vouchers") public List<Voucher> publicVouchers(){LocalDateTime now=LocalDateTime.now();return vouchers.findAll().stream().filter(v->v.isActive()&&(v.getExpiresAt()==null||!v.getExpiresAt().isBefore(now))&&(v.getUsageLimit()==null||v.getUsedCount()<v.getUsageLimit())).toList();}
 @GetMapping("/admin/vouchers") public List<Voucher> allVouchers(){return vouchers.findAll();}
 @PostMapping("/admin/vouchers") public Voucher saveVoucher(@Valid @RequestBody Voucher v){boolean creating=v.getId()==null;v.setCode(v.getCode().trim().toUpperCase());Voucher existing=creating?vouchers.findByCodeIgnoreCase(v.getCode()).orElse(null):null;if(existing!=null)throw new IllegalArgumentException("Ma voucher da ton tai");Voucher saved=vouchers.save(v);if(creating&&saved.isActive())notifyVoucher(saved);return saved;}
 @PutMapping("/admin/vouchers/{id}") public Voucher updateVoucher(@PathVariable Long id,@Valid @RequestBody Voucher v){v.setId(id);v.setCode(v.getCode().trim().toUpperCase());return vouchers.save(v);}
 @DeleteMapping("/admin/vouchers/{id}") public void deleteVoucher(@PathVariable Long id){vouchers.deleteById(id);}
 @GetMapping("/vouchers/wallet/{userId}") public List<UserSavedVoucher> savedVoucherWallet(@PathVariable Long userId){return savedVouchers.findByUserIdOrderBySavedAtDesc(userId);}
 @PostMapping("/vouchers/wallet/{userId}/{voucherId}") public UserSavedVoucher saveVoucherToWallet(@PathVariable Long userId,@PathVariable Long voucherId){
  if(userId==null||userId<=0)throw new IllegalArgumentException("Tai khoan khong hop le");
  Voucher voucher=vouchers.findById(voucherId).orElseThrow(()->new NoSuchElementException("Voucher khong ton tai"));
  return savedVouchers.findByUserIdAndVoucherId(userId,voucherId).orElseGet(()->{
   try{
    UserSavedVoucher saved=new UserSavedVoucher();
    saved.setUserId(userId);
    saved.setVoucher(voucher);
    saved.setSavedAt(LocalDateTime.now());
    return savedVouchers.save(saved);
   }catch(DataIntegrityViolationException ex){
    return savedVouchers.findByUserIdAndVoucherId(userId,voucherId).orElseThrow(()->ex);
   }
  });
 }
 @DeleteMapping("/vouchers/wallet/{userId}/{voucherId}") public void removeVoucherFromWallet(@PathVariable Long userId,@PathVariable Long voucherId){savedVouchers.findByUserIdAndVoucherId(userId,voucherId).ifPresent(savedVouchers::delete);}

 @GetMapping("/banners") public List<Banner> publicBanners(){LocalDateTime now=LocalDateTime.now();return banners.findAllByOrderBySortOrderAsc().stream().filter(b->b.isActive()&&(b.getStartsAt()==null||!b.getStartsAt().isAfter(now))&&(b.getEndsAt()==null||!b.getEndsAt().isBefore(now))).toList();}
 @GetMapping("/admin/banners") public List<Banner> allBanners(){return banners.findAllByOrderBySortOrderAsc();}
 @PostMapping("/admin/banners") public Banner saveBanner(@RequestBody Banner b){return banners.save(b);}
 @PutMapping("/admin/banners/{id}") public Banner updateBanner(@PathVariable Long id,@RequestBody Banner b){b.setId(id);return banners.save(b);}
 @DeleteMapping("/admin/banners/{id}") public void deleteBanner(@PathVariable Long id){banners.deleteById(id);}
 @PostMapping(value="/admin/banners/upload",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
 public Map<String,String> upload(@RequestPart("file") MultipartFile file) throws IOException {if(file.isEmpty()||file.getContentType()==null||!file.getContentType().startsWith("image/"))throw new IllegalArgumentException("File anh khong hop le");if(file.getSize()>5*1024*1024)throw new IllegalArgumentException("Anh toi da 5MB");String ext=Optional.ofNullable(file.getOriginalFilename()).filter(n->n.contains(".")).map(n->n.substring(n.lastIndexOf('.'))).orElse(".jpg");String name=UUID.randomUUID()+ext;Path dir=Paths.get("uploads","banners");Files.createDirectories(dir);Files.copy(file.getInputStream(),dir.resolve(name),StandardCopyOption.REPLACE_EXISTING);return Map.of("url","/api/shop/media/banners/"+name);}
 @GetMapping(value="/media/banners/{name}") public ResponseEntity<byte[]> media(@PathVariable String name)throws IOException {Path file=Paths.get("uploads","banners").resolve(Paths.get(name).getFileName());if(!Files.exists(file))return ResponseEntity.notFound().build();return ResponseEntity.ok().contentType(MediaType.parseMediaType(Files.probeContentType(file))).body(Files.readAllBytes(file));}
 @PostMapping(value="/support/upload",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
 public Map<String,String> uploadSupportMedia(@RequestPart("file") MultipartFile file) throws IOException {if(file.isEmpty()||file.getContentType()==null||(!file.getContentType().startsWith("image/")&&!file.getContentType().startsWith("video/")))throw new IllegalArgumentException("File minh chung phai la anh hoac video");if(file.getSize()>50*1024*1024)throw new IllegalArgumentException("Anh/video toi da 50MB");String ext=Optional.ofNullable(file.getOriginalFilename()).filter(n->n.contains(".")).map(n->n.substring(n.lastIndexOf('.'))).orElse(file.getContentType().startsWith("video/")?".mp4":".jpg");String name=UUID.randomUUID()+ext;Path dir=Paths.get("uploads","support");Files.createDirectories(dir);Files.copy(file.getInputStream(),dir.resolve(name),StandardCopyOption.REPLACE_EXISTING);return Map.of("url","/api/shop/media/support/"+name,"type",file.getContentType(),"name",Optional.ofNullable(file.getOriginalFilename()).orElse(name));}
 @GetMapping(value="/media/support/{name}") public ResponseEntity<byte[]> supportMedia(@PathVariable String name)throws IOException {Path file=Paths.get("uploads","support").resolve(Paths.get(name).getFileName());if(!Files.exists(file))return ResponseEntity.notFound().build();return ResponseEntity.ok().contentType(MediaType.parseMediaType(Files.probeContentType(file))).body(Files.readAllBytes(file));}

 @GetMapping("/news") public List<NewsArticle> publicNews(){return news.findByActiveTrueOrderByCreatedAtDesc();}
 @GetMapping("/news/{id}") public NewsArticle publicNewsDetail(@PathVariable Long id){NewsArticle article=news.findById(id).orElseThrow();if(!article.isActive())throw new NoSuchElementException("Khong tim thay bai viet");return article;}
 @GetMapping("/admin/news") public List<NewsArticle> allNews(){return news.findAllByOrderByCreatedAtDesc();}
 @PostMapping("/admin/news") public NewsArticle saveNews(@RequestBody NewsArticle article){article.setId(null);normalizeNews(article);return news.save(article);}
 @PutMapping("/admin/news/{id}") public NewsArticle updateNews(@PathVariable Long id,@RequestBody NewsArticle article){NewsArticle existing=news.findById(id).orElseThrow();existing.setTitle(article.getTitle());existing.setSummary(article.getSummary());existing.setImageUrl(article.getImageUrl());existing.setContent(article.getContent());existing.setActive(article.isActive());normalizeNews(existing);return news.save(existing);}
 @DeleteMapping("/admin/news/{id}") public void deleteNews(@PathVariable Long id){news.deleteById(id);}

 @PostMapping("/support") public SupportTicket createTicket(@RequestBody SupportTicket t){
  if(t==null)throw new IllegalArgumentException("Thong tin ho tro khong hop le");
  if(t.getTopic()==null||t.getTopic().isBlank())throw new IllegalArgumentException("Vui long chon chu de ho tro");
  if(t.getName()==null||t.getName().isBlank())t.setName("Khach hang");
  if(t.getEmail()==null)t.setEmail("");
  if(t.getMessage()==null||t.getMessage().isBlank())throw new IllegalArgumentException("Noi dung ho tro khong duoc de trong");
  if(t.getMessage().length()>20000)throw new IllegalArgumentException("Noi dung khieu nai qua dai, vui long rut gon mo ta hoac bot tep dinh kem");
  if("COMPLAINT".equals(t.getTopic())){
   if(t.getOrderId()==null)throw new IllegalArgumentException("Khieu nai can gan voi mot don hang");
   Order order=orders.findById(t.getOrderId()).orElseThrow(()->new IllegalArgumentException("Khong tim thay don hang"));
   if(!"COMPLETED".equals(order.getStatus()))throw new IllegalArgumentException("Chi co the khieu nai don da giao");
   if(t.getUserId()!=null&&order.getUser()!=null&&order.getUser().getId()!=null&&!order.getUser().getId().equals(t.getUserId()))throw new IllegalArgumentException("Don hang khong thuoc tai khoan hien tai");
  }
  attachOrderContext(t);
  t.setId(null);t.setTicketCode("SUP-"+UUID.randomUUID().toString().substring(0,8).toUpperCase());t.setStatus("NEW");t.setCreatedAt(LocalDateTime.now());t.setUpdatedAt(LocalDateTime.now());t.setDueAt(LocalDateTime.now().plusHours(24));SupportTicket saved=tickets.save(t);saveMessage(saved,"CUSTOMER",saved.getName(),saved.getMessage(),true);saveMessage(saved,"ADMIN","Hệ thống","Xin vui lòng chờ một lát, nhân viên sẽ hỗ trợ bạn ngay.",false);notifySupport(saved,"SportZone đã nhận yêu cầu hỗ trợ","Yêu cầu "+saved.getTicketCode()+" đã được ghi nhận. Bộ phận hỗ trợ sẽ phản hồi sớm nhất.");return saved;}
 @GetMapping("/support/user/{userId}") public List<SupportTicket> userTickets(@PathVariable Long userId){return tickets.findByUserIdOrderByCreatedAtDesc(userId);}
 @GetMapping("/admin/support") public List<SupportTicket> allTickets(){return tickets.findAll();}
 @PutMapping("/admin/support/{id}") public SupportTicket updateTicket(@PathVariable Long id,@RequestBody Map<String,Object> changes){SupportTicket t=tickets.findById(id).orElseThrow();String oldStatus=t.getStatus();if(changes.containsKey("status"))t.setStatus(String.valueOf(changes.get("status")));if(changes.containsKey("priority"))t.setPriority(String.valueOf(changes.get("priority")));if(changes.containsKey("assignedTo"))lockSupportTicket(t,String.valueOf(changes.get("assignedTo")));if(changes.containsKey("adminResponse"))t.setAdminResponse(String.valueOf(changes.get("adminResponse")));if(changes.containsKey("resolution"))t.setResolution(String.valueOf(changes.get("resolution")));t.setUpdatedAt(LocalDateTime.now());SupportTicket saved=tickets.save(t);if(!Objects.equals(oldStatus,saved.getStatus())&&("RESOLVED".equals(saved.getStatus())||"CLOSED".equals(saved.getStatus())))notifySupport(saved,"Yêu cầu hỗ trợ đã được cập nhật","Yêu cầu "+saved.getTicketCode()+" hiện ở trạng thái "+supportStatus(saved.getStatus())+".");return saved;}
 @GetMapping("/support/{ticketId}/messages") public List<SupportMessage> ticketMessages(@PathVariable Long ticketId){tickets.findById(ticketId).orElseThrow();return messages.findByTicketIdOrderByCreatedAtAsc(ticketId);}
 @PostMapping("/support/{ticketId}/messages") public SupportMessage customerMessage(@PathVariable Long ticketId,@RequestBody Map<String,Object> body){SupportTicket t=tickets.findById(ticketId).orElseThrow();String text=String.valueOf(body.getOrDefault("message","")).trim();if(text.isBlank())throw new IllegalArgumentException("Noi dung chat khong duoc de trong");boolean needsAutoReply=!"CUSTOMER_REPLY".equals(t.getStatus());t.setStatus("CUSTOMER_REPLY");t.setUpdatedAt(LocalDateTime.now());tickets.save(t);SupportMessage custMsg=saveMessage(t,"CUSTOMER",String.valueOf(body.getOrDefault("senderName",t.getName())),text,true);if(needsAutoReply){saveMessage(t,"ADMIN","Hệ thống","Xin vui lòng chờ một lát, nhân viên sẽ hỗ trợ bạn ngay.",false);}return custMsg;}
 @PostMapping("/admin/support/{ticketId}/messages") public SupportMessage adminMessage(@PathVariable Long ticketId,@RequestBody Map<String,Object> body){SupportTicket t=tickets.findById(ticketId).orElseThrow();String text=String.valueOf(body.getOrDefault("message","")).trim();if(text.isBlank())throw new IllegalArgumentException("Noi dung chat khong duoc de trong");String agent=supportAgentIdentity(body);lockSupportTicket(t,agent);t.setStatus("PROCESSING");t.setAdminResponse(text);t.setUpdatedAt(LocalDateTime.now());tickets.save(t);SupportMessage saved=saveMessage(t,"ADMIN",String.valueOf(body.getOrDefault("senderName",agent)),text,false);notifySupport(t,"SportZone đã phản hồi hỗ trợ","Yêu cầu "+t.getTicketCode()+" vừa có phản hồi mới từ bộ phận hỗ trợ.");return saved;}
 @DeleteMapping("/support/user/{userId}/{ticketId}") public ResponseEntity<?> deleteUserSupportTicket(@PathVariable Long userId,@PathVariable Long ticketId){SupportTicket t=tickets.findById(ticketId).orElseThrow();if(t.getUserId()==null||!t.getUserId().equals(userId))throw new IllegalArgumentException("Ticket khong thuoc tai khoan hien tai");deleteClosedSupportTicket(t);return ResponseEntity.noContent().build();}
 @DeleteMapping("/admin/support/{ticketId}") public ResponseEntity<?> deleteAdminSupportTicket(@PathVariable Long ticketId){SupportTicket t=tickets.findById(ticketId).orElseThrow();deleteClosedSupportTicket(t);return ResponseEntity.noContent().build();}

 private void normalizeNews(NewsArticle article){if(article.getTitle()==null||article.getTitle().isBlank())throw new IllegalArgumentException("Tieu de bai viet khong duoc de trong");if(article.getContent()==null)article.setContent("");if(article.getSummary()==null)article.setSummary("");if(article.getImageUrl()==null)article.setImageUrl("");}
 private void deleteClosedSupportTicket(SupportTicket ticket){if(ticket==null)return;if("COMPLAINT".equals(ticket.getTopic()))throw new IllegalArgumentException("Khieu nai can duoc luu trong lich su xu ly");if(!isClosedSupportStatus(ticket.getStatus()))throw new IllegalArgumentException("Chi co the xoa chat khi ho tro da xu ly hoac da dong");tickets.delete(ticket);}
 private String supportAgentIdentity(Map<String,Object> body){String email=String.valueOf(body.getOrDefault("senderEmail","")).trim();if(email.isBlank())email=String.valueOf(body.getOrDefault("senderName","SportZone Support")).trim();return email.isBlank()?"SportZone Support":email;}
 private void lockSupportTicket(SupportTicket ticket,String agent){String current=ticket.getAssignedTo()==null?"":ticket.getAssignedTo().trim();if(current.isBlank()){ticket.setAssignedTo(agent);return;}if(!current.equalsIgnoreCase(agent))throw new IllegalArgumentException("Ticket nay dang duoc phu trach boi "+current+", nhan vien khac khong the vao doan chat nay");}
 private void attachOrderContext(SupportTicket ticket){if(ticket==null||ticket.getOrderId()==null)return;try{Order order=orders.findById(ticket.getOrderId()).orElse(null);if(order==null)return;if(ticket.getUserId()!=null&&order.getUser()!=null&&order.getUser().getId()!=null&&!order.getUser().getId().equals(ticket.getUserId()))throw new IllegalArgumentException("Don hang khong thuoc tai khoan hien tai");ticket.setOrderCode(order.getOrderCode()!=null?order.getOrderCode():String.valueOf(order.getId()));List<Item> items=order.getItems()==null?List.of():order.getItems();Item selected=items.stream().filter(i->ticket.getItemId()!=null&&ticket.getItemId().equals(i.getId())).findFirst().orElse(items.isEmpty()?null:items.get(0));if(selected==null)return;ticket.setItemId(selected.getId());ticket.setProductId(selected.getSourceProductId()!=null?selected.getSourceProductId():(selected.getProduct()!=null?selected.getProduct().getId():null));if(ticket.getProductName()==null||ticket.getProductName().isBlank())ticket.setProductName(selected.getProductNameSnapshot()!=null?selected.getProductNameSnapshot():(selected.getProduct()!=null?selected.getProduct().getProductName():"San pham"));if(ticket.getProductImageUrl()==null||ticket.getProductImageUrl().isBlank())ticket.setProductImageUrl(selected.getProductImageUrl());ticket.setProductSize(selected.getSize());ticket.setProductSku(selected.getSku());ticket.setProductQuantity(selected.getQuantity());ticket.setProductPrice(selected.getUnitPrice());}catch(IllegalArgumentException e){throw e;}catch(Exception ignored){}}
 private void notifyVoucher(Voucher voucher){try{Map<String,Object> n=new HashMap<>();n.put("title","Voucher mới: "+voucher.getCode());n.put("message",voucher.getTitle()+" đã có trên SportZone. Mở ví voucher để xem điều kiện và lưu ưu đãi.");n.put("type","PROMOTION");n.put("linkUrl","/vouchers");n.put("actionText","Xem voucher");n.put("metadata","{\"voucherId\":"+voucher.getId()+",\"code\":\""+escapeJson(voucher.getCode())+"\"}");userClient.broadcastNotification(n);}catch(Exception ignored){}}
 private void notifySupport(SupportTicket ticket,String title,String message){if(ticket==null||ticket.getUserId()==null)return;try{Map<String,Object> n=new HashMap<>();n.put("userId",ticket.getUserId());n.put("title",title);n.put("message",message);n.put("type","SUPPORT");n.put("linkUrl","/support");n.put("actionText","Xem hỗ trợ");n.put("metadata","{\"ticketId\":"+ticket.getId()+",\"ticketCode\":\""+escapeJson(ticket.getTicketCode())+"\"}");userClient.createNotification(n);}catch(Exception ignored){}}
 private String supportStatus(String status){if(status==null)return "đang xử lý";return switch(status.toUpperCase()){case "RESOLVED"->"đã giải quyết";case "CLOSED"->"đã đóng";case "PROCESSING"->"đang xử lý";default->status;};}
 private boolean isClosedSupportStatus(String status){return "RESOLVED".equalsIgnoreCase(status)||"CLOSED".equalsIgnoreCase(status);}
 private String escapeJson(String value){return value==null?"":value.replace("\\","\\\\").replace("\"","\\\"");}
 private SupportMessage saveMessage(SupportTicket ticket,String senderType,String senderName,String text,boolean customerRead){if(text==null||text.isBlank())return null;SupportMessage msg=new SupportMessage();msg.setTicket(ticket);msg.setSenderType(senderType);msg.setSenderName(senderName);msg.setMessage(text.trim());msg.setCreatedAt(LocalDateTime.now());msg.setReadByCustomer(customerRead);msg.setReadByAdmin(!customerRead);return messages.save(msg);}
}
