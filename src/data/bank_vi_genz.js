// Ngân hàng câu hỏi tiếng Việt chủ đề gen Y / gen Z (đời sống hiện đại). Tự soạn cho game này.
// KHÔNG có bộ dữ liệu Krillion tiếng Việt công khai nào có số liệu độ hiếm (đã tìm ngày 17/12/2026, xem DATA-VI.md).
// Độ hiếm ở đây là ƯỚC LƯỢNG theo thang trong DATA-VI.md (độ phổ biến trên mạng xã hội, quy mô, độ nổi tiếng),
// không phải số liệu người chơi thật. Game ghi lại câu trả lời thật để tính lại (tools/recalibrate.mjs).
// Cú pháp giống bank_vi.js: "# câu hỏi ~ gợi ý", rồi P/T/S/R/D/K: đáp án; đáp án|tên khác
// Sau cải cách hành chính 1/7/2025 không còn cấp quận, huyện; câu hỏi nói rõ "quận, huyện cũ".
export default String.raw`
# Kể tên một quận hoặc huyện cũ của TP.HCM (trước 7/2025) ~ Càng ít người nghĩ tới càng hiếm
P: Quận 1|Q1; Quận 7|Q7; Bình Thạnh; Thủ Đức|TP Thủ Đức|Thành phố Thủ Đức
S: Quận 3|Q3; Quận 5|Q5; Quận 10|Q10; Gò Vấp; Phú Nhuận; Tân Bình; Quận 2|Q2; Quận 9|Q9
R: Quận 4|Q4; Quận 6|Q6; Quận 8|Q8; Quận 11|Q11; Quận 12|Q12; Tân Phú; Bình Tân; Củ Chi
D: Hóc Môn; Bình Chánh; Cần Giờ
K: Nhà Bè

# Kể tên một quận hoặc huyện, thị xã cũ của Hà Nội (trước 7/2025)
P: Hoàn Kiếm; Ba Đình; Cầu Giấy; Đống Đa; Hai Bà Trưng
S: Tây Hồ; Thanh Xuân; Hoàng Mai; Long Biên; Hà Đông; Nam Từ Liêm; Bắc Từ Liêm|Từ Liêm
R: Gia Lâm; Đông Anh; Sóc Sơn; Thanh Trì; Sơn Tây; Ba Vì; Hoài Đức; Mê Linh
D: Chương Mỹ; Thạch Thất; Quốc Oai; Đan Phượng; Thường Tín; Mỹ Đức; Phúc Thọ; Phú Xuyên
K: Ứng Hòa

# Kể tên một trường đại học ở TP.HCM (kể cả Bình Dương, Bà Rịa Vũng Tàu cũ) ~ Tên tắt như UEH, RMIT cũng được
P: ĐH Bách khoa TP.HCM|Bách khoa|Bách khoa Sài Gòn|HCMUT|BK; ĐH Kinh tế TP.HCM|Kinh tế|UEH; RMIT|ĐH RMIT; ĐH Khoa học Tự nhiên|Khoa học Tự nhiên|KHTN|HCMUS
S: ĐH FPT|FPT; ĐH Ngoại thương cơ sở 2|Ngoại thương|FTU; ĐH Tôn Đức Thắng|Tôn Đức Thắng|TDTU; ĐH Sư phạm TP.HCM|Sư phạm|HCMUE; ĐH Y Dược TP.HCM|Y Dược|UMP; ĐH Công nghệ Thông tin|UIT; ĐH Khoa học Xã hội và Nhân văn|Nhân văn|USSH; ĐH Luật TP.HCM|Luật|ULAW; ĐH Văn Lang|Văn Lang|VLU; HUTECH|ĐH Công nghệ TP.HCM; ĐH Sư phạm Kỹ thuật|Sư phạm Kỹ thuật|SPKT|HCMUTE; ĐH Quốc tế|IU
R: ĐH Kinh tế Luật|UEL; ĐH Công nghiệp TP.HCM|Công nghiệp|IUH; ĐH Hoa Sen|Hoa Sen|HSU; ĐH Nguyễn Tất Thành|NTTU; ĐH Ngân hàng TP.HCM|Ngân hàng|HUB; ĐH Tài chính Marketing|UFM; ĐH Mở TP.HCM|ĐH Mở|OU; ĐH Nông Lâm TP.HCM|Nông Lâm|NLU; ĐH Giao thông Vận tải TP.HCM|UTH; ĐH Kiến trúc TP.HCM|Kiến trúc|UAH; ĐH Sài Gòn|SGU; ĐH Y khoa Phạm Ngọc Thạch|Phạm Ngọc Thạch|PNT; ĐH Fulbright Việt Nam|Fulbright; ĐH Kinh tế Tài chính|UEF; ĐH Ngoại ngữ Tin học|HUFLIT
D: ĐH Hồng Bàng|HIU; ĐH Văn Hiến; ĐH Gia Định; ĐH Công Thương TP.HCM|HUIT|Công nghiệp Thực phẩm; ĐH Tài nguyên và Môi trường TP.HCM; ĐH Văn hóa TP.HCM; ĐH Mỹ thuật TP.HCM; Nhạc viện TP.HCM|Nhạc viện; ĐH Sân khấu Điện ảnh TP.HCM; ĐH Thể dục Thể thao TP.HCM; ĐH Quốc tế Sài Gòn|SIU; ĐH Công nghệ Sài Gòn|STU; ĐH Hùng Vương TP.HCM; ĐH Thủ Dầu Một|TDMU; ĐH Việt Đức|VGU; Học viện Hàng không Việt Nam|Học viện Hàng không; ĐH Giao thông Vận tải phân hiệu TP.HCM|UTC2; ĐH Quốc tế Miền Đông|EIU; ĐH Bà Rịa Vũng Tàu|BVU

# Kể tên một trường đại học hoặc học viện ở Hà Nội ~ Tên tắt như NEU, HUST cũng được
P: ĐH Bách khoa Hà Nội|Bách khoa Hà Nội|Bách khoa|HUST; ĐH Kinh tế Quốc dân|Kinh tế Quốc dân|NEU; ĐH Ngoại thương|Ngoại thương|FTU; ĐH Quốc gia Hà Nội|Quốc gia|VNU
S: Học viện Ngoại giao|DAV; Học viện Báo chí và Tuyên truyền|Báo chí|AJC; ĐH Y Hà Nội|Y Hà Nội|HMU; ĐH Sư phạm Hà Nội|Sư phạm Hà Nội|HNUE; ĐH Thương mại|Thương mại|TMU; Học viện Tài chính|AOF; Học viện Ngân hàng|BA; Học viện Bưu chính Viễn thông|PTIT|Bưu chính; ĐH Xây dựng|Xây dựng|HUCE|NUCE; ĐH Luật Hà Nội|Luật Hà Nội|HLU; ĐH Hà Nội|HANU; ĐH Ngoại ngữ|ULIS; ĐH Công nghệ|UET; ĐH FPT Hà Nội|FPT Hà Nội; VinUni|ĐH VinUni
R: ĐH Giao thông Vận tải|Giao thông Vận tải|UTC; ĐH Thủy lợi|TLU; ĐH Kiến trúc Hà Nội|HAU; ĐH Mỏ Địa chất|HUMG; ĐH Khoa học Tự nhiên Hà Nội|HUS; ĐH Khoa học Xã hội và Nhân văn Hà Nội|USSH Hà Nội; ĐH Kinh tế ĐHQGHN|UEB; Học viện Kỹ thuật Quân sự|MTA|Kỹ thuật Quân sự; Học viện Nông nghiệp Việt Nam|VNUA|Nông nghiệp; ĐH Dược Hà Nội|HUP; ĐH Công nghiệp Hà Nội|HaUI; ĐH Thăng Long; ĐH Phenikaa; British University Vietnam|BUV; RMIT Hà Nội
D: ĐH Điện lực|EPU; Học viện Chính sách và Phát triển; Học viện Hành chính Quốc gia; ĐH Mỹ thuật Công nghiệp; ĐH Sân khấu Điện ảnh Hà Nội; Học viện Âm nhạc Quốc gia Việt Nam|Nhạc viện Hà Nội; ĐH Văn hóa Hà Nội; ĐH Mở Hà Nội; ĐH Đại Nam; ĐH Kinh doanh và Công nghệ Hà Nội|HUBT; ĐH Việt Nhật|VJU; Học viện An ninh nhân dân; Học viện Cảnh sát nhân dân; ĐH Y tế Công cộng; Học viện Y Dược học cổ truyền Việt Nam
K: Học viện Phụ nữ Việt Nam; Học viện Quản lý Giáo dục; ĐH Nguyễn Trãi

# Kể tên một trường đại học ở tỉnh, thành ngoài Hà Nội và TP.HCM
P: ĐH Cần Thơ; ĐH Đà Nẵng; ĐH Huế; ĐH Duy Tân|Duy Tân
S: ĐH Bách khoa Đà Nẵng; ĐH Kinh tế Đà Nẵng; ĐH Vinh; ĐH Thái Nguyên; ĐH Đà Lạt; ĐH Nha Trang; ĐH Quy Nhơn; ĐH Hàng hải Việt Nam|Hàng hải; ĐH Y Dược Huế; ĐH Sư phạm Huế
R: ĐH Tây Nguyên; ĐH Y Dược Cần Thơ; ĐH Hải Phòng; ĐH Hồng Đức; ĐH An Giang; ĐH Đồng Tháp; ĐH Trà Vinh; ĐH Nam Cần Thơ; ĐH Ngoại ngữ Đà Nẵng; ĐH Sư phạm Đà Nẵng; ĐH Nông Lâm Huế; ĐH Kinh tế Huế
D: ĐH Tây Bắc; ĐH Quảng Nam; ĐH Phú Yên; ĐH Hà Tĩnh; ĐH Hạ Long; ĐH Tây Đô; ĐH Tân Trào; ĐH Hùng Vương (Phú Thọ); ĐH Hoa Lư; ĐH Phạm Văn Đồng; ĐH Xây dựng Miền Trung
K: ĐH Bạc Liêu

# Kể tên một trường THPT chuyên hoặc trường cấp 3 nổi tiếng ở Việt Nam
P: Chuyên Lê Hồng Phong|Lê Hồng Phong; Ams|Hà Nội Amsterdam|Chuyên Hà Nội Amsterdam; Phổ thông Năng khiếu|PTNK|Năng khiếu; Chu Văn An
S: Trần Đại Nghĩa|Chuyên Trần Đại Nghĩa; Chuyên Khoa học Tự nhiên|Chuyên Tự nhiên|KHTN; Chuyên Sư phạm|CSP; Chuyên Ngoại ngữ|CNN; Lê Quý Đôn (Đà Nẵng)|Chuyên Lê Quý Đôn; Quốc Học Huế|Quốc Học; Chuyên Nguyễn Huệ; Nguyễn Thượng Hiền; Gia Định
R: Chuyên Hà Nội Amsterdam cơ sở 2; Chuyên Lương Thế Vinh (Đồng Nai)|Lương Thế Vinh; Chuyên Lam Sơn; Chuyên Phan Bội Châu; Chuyên Trần Phú (Hải Phòng)|Trần Phú; Chuyên Bắc Ninh; Chuyên Lý Tự Trọng (Cần Thơ)|Lý Tự Trọng; Chuyên Thăng Long (Đà Lạt); Chuyên Hùng Vương; Lê Quý Đôn (TP.HCM); Marie Curie; Bùi Thị Xuân; Việt Đức
D: Chuyên Hạ Long; Chuyên Hà Tĩnh; Chuyên Quang Trung (Bình Phước); Chuyên Nguyễn Bỉnh Khiêm; Chuyên Lê Khiết; Chuyên Thoại Ngọc Hầu; Chuyên Bến Tre; Chuyên Lê Quý Đôn (Vũng Tàu); Chuyên Biên Hòa; Chuyên Nguyễn Trãi (Hải Dương); Chuyên Thái Bình; Chuyên Vĩnh Phúc

# Kể tên một trung tâm thương mại hoặc mall ở TP.HCM
P: Vincom Đồng Khởi|Vincom Center; Aeon Mall Tân Phú|Aeon Tân Phú|Aeon; Landmark 81; Crescent Mall
S: Saigon Centre|Takashimaya; Vạn Hạnh Mall; SC VivoCity|VivoCity; Gigamall|Giga Mall; Vincom Landmark 81; Diamond Plaza; Estella Place; Aeon Bình Tân; Vincom Mega Mall Thảo Điền|Vincom Thảo Điền
R: Thiso Mall; Saigon Square; Parkson; Lotte Mart Quận 7; Pandora City; Hùng Vương Plaza; Sense City; Vincom 3/2; Emart Gò Vấp|Emart; Union Square|Saigon Tax|Thương xá Tax; Thiso Mall Sala
D: Satra Centre Mall; Nowzone; Vincom Plaza Lê Văn Việt; Big C Âu Cơ|GO! Âu Cơ; Lotte Mart Gò Vấp; SC Mall Bình Dương; Aeon Mall Bình Dương Canary; Vincom Phan Văn Trị

# Kể tên một trung tâm thương mại ở Hà Nội
P: Vincom Bà Triệu; Royal City|Vincom Royal City; Times City|Vincom Times City; Aeon Mall Long Biên|Aeon Long Biên; Lotte Mall Tây Hồ|Lotte Mall
S: Aeon Mall Hà Đông|Aeon Hà Đông; Tràng Tiền Plaza; Vincom Mega Mall Smart City; Vincom Nguyễn Chí Thanh; Lotte Center Hà Nội|Lotte Center; The Garden Mall|The Garden; Mipec Long Biên|Mipec; Indochina Plaza|IPH; Vincom Long Biên
R: Savico Megamall; Hồ Gươm Plaza; Vincom Phạm Ngọc Thạch; Vincom Trần Duy Hưng; Mipec Tower Tây Sơn; Big C Thăng Long|GO! Thăng Long; Artemis; Machinco; Parkson Viettower
D: Melinh Plaza; Vincom Metropolis|Metropolis Liễu Giai; Grand Plaza; Hà Nội Centerpoint; Vincom Ocean Park
K: Tháp Hà Nội|Hanoi Tower

# Kể tên một chuỗi cà phê có mặt ở Việt Nam
P: Highlands Coffee|Highlands; The Coffee House; Phúc Long; Starbucks; Katinat
S: Cộng Cà Phê|Cộng; Trung Nguyên Legend|Trung Nguyên; Phê La; Passio; Ông Bầu; Milano
R: Napoli Coffee; Urban Station|Urban; Effoc; Cafe Amazon; Paris Baguette; Trung Nguyên E-Coffee|E-Coffee; Saigon Ơi; Hồng Trà Ngô Gia
D: Coffee Bean|The Coffee Bean & Tea Leaf; Gloria Jean's; Là Việt Coffee|Là Việt
K: Cafe Giảng|Giảng

# Kể tên một thương hiệu trà sữa có mặt ở Việt Nam
P: Gong Cha; Koi Thé|Koi; Phúc Long
S: Ding Tea; The Alley; Royaltea; Tiger Sugar; Chagee; Heytea; Katinat; Feeling Tea
R: Hồng Trà Ngô Gia|Ngô Gia; Maycha; Sharetea; Chatime; Xingfu Tang
D: Tealive

# Kể tên một loại topping trà sữa
P: Trân châu đen|Trân châu; Trân châu trắng; Thạch dừa; Pudding|Pudding trứng; Kem cheese|Kem phô mai|Kem muối
S: Trân châu đường đen; Thạch củ năng; Thạch cà phê; Nha đam; Đậu đỏ; Flan|Bánh flan; Trân châu hoàng kim; Sương sáo|Thạch đen
R: Khoai môn; Thạch rau câu; Kem trứng; Thạch trái cây; Trân châu baby; Hạt é; Thạch phô mai; Thạch lựu; Trân châu ngọc trai
D: Thạch đào; Thạch vải; Hạt chia; Khúc bạch; Sương sa; Bánh oreo vụn|Oreo; Kem tươi; Thạch cầu vồng
K: Trân châu sợi; Thạch nha đam sợi

# Kể tên một món ăn vặt của học sinh trước cổng trường
P: Bánh tráng trộn; Cá viên chiên; Xúc xích chiên|Xúc xích; Trà sữa; Bánh tráng nướng
S: Bò bía; Xoài lắc; Kem; Bánh mì que; Hột vịt lộn|Trứng vịt lộn; Bột chiên; Nem chua rán; Khoai tây chiên; Bánh flan; Bắp xào; Kẹo kéo; Snack|Bim bim
R: Phô mai que; Cút lộn xào me; Bánh tráng cuốn; Bánh gối; Gỏi khô bò; Ốc; Chè; Bánh bao; Xôi; Me ngâm; Cóc dầm|Cóc lắc; Bánh cuốn; Bánh ướt; Bò khô; Nước mía; Sữa chua trân châu
D: Ô mai; Bánh tráng me; Kem que; Khoai lang lắc phô mai|Khoai lang lắc; Bánh rán; Kẹo bông gòn|Kẹo bông; Tò he; Bánh trứng nhện|Bánh trứng gà non; Kẹo me; Mía ghim; Bánh tai heo
K: Bánh xèo kẹp|Bánh đập; Kẹo mạch nha|Mạch nha

# Kể tên một món ăn đường phố Sài Gòn
P: Cơm tấm; Bánh mì; Hủ tiếu; Bánh tráng trộn; Ốc
S: Phá lấu; Bột chiên; Súp cua; Bánh xèo; Bò bía; Bánh canh cua; Hủ tiếu gõ; Xôi; Bánh cuốn; Bánh flan; Gỏi cuốn; Bánh tráng nướng
R: Bánh khọt; Bánh căn; Bánh ướt; Bánh hỏi; Nem nướng; Mì xào giòn; Há cảo; Sủi cảo; Tàu hũ nước đường|Tàu hũ; Sương sa hạt lựu; Chè Thái; Bánh bò thốt nốt; Lẩu bò; Gỏi khô bò; Bò lá lốt; Cháo lòng
D: Hột vịt lộn xào me; Bánh bột lọc; Bánh giò; Cháo ếch Singapore|Cháo ếch; Mì vịt tiềm; Bánh mì chảo; Bánh canh ghẹ; Lòng nướng; Bánh da lợn; Bò kho; Bánh tằm bì
K: Bánh chuối nướng

# Kể tên một món ăn đường phố Hà Nội
P: Phở; Bún chả; Bún đậu mắm tôm; Bánh mì; Nem chua rán
S: Bún riêu; Bún thang; Phở cuốn; Xôi xéo; Trà chanh; Bánh gối; Chả cá Lã Vọng|Chả cá; Bún ốc; Bánh tôm Hồ Tây|Bánh tôm; Kem Tràng Tiền; Ốc luộc
R: Nộm bò khô; Bánh đúc nóng|Bánh đúc; Mì vằn thắn; Cháo sườn; Bún mọc; Chè khúc bạch; Sữa chua trân châu; Bún ngan; Miến lươn; Bánh mì pate; Cốm; Phở chiên phồng|Phở chiên
D: Bún dọc mùng|Bún doọc mùng; Bánh khúc; Bánh rán mặn; Bánh giò; Ốc nguội; Chè bà cốt; Lẩu riêu cua; Phở trộn; Bánh tẻ; Bún chả que tre
K: Bánh đa kê

# Kể tên một thương hiệu mì gói ở Việt Nam
P: Hảo Hảo; Omachi; Kokomi; Cung Đình
S: Gấu Đỏ; Miliket; Đệ Nhất; Vifon; 3 Miền; Tiến Vua; Shin Ramyun|Shin; Indomie
R: Mì Lẩu Thái; Nissin; Samyang; Koreno; Mama

# Kể tên một loại nước ngọt hoặc nước giải khát đóng chai bán ở Việt Nam
P: Coca-Cola|Coca|Coke; Pepsi; Sting; 7Up; Trà xanh 0 độ|0 độ
S: Number 1; Fanta; Sprite; Mirinda; Red Bull|Bò húc; C2; Dr Thanh|Trà thảo mộc Dr Thanh; Revive; Aquafina; Lavie; Wake-up 247
R: Sá xị Chương Dương|Sá xị; Twister; Lipton; Nutriboost; Boncha; Fuze Tea; Trà Ô Long Tea Plus|Tea Plus; Pocari Sweat; Mountain Dew; Schweppes; Rockstar; Warrior; Vĩnh Hảo
D: Monster

# Kể tên một ứng dụng gọi xe hoặc hãng taxi ở Việt Nam
P: Grab; Be; Xanh SM; Gojek
S: Mai Linh; Vinasun; Uber
R: FastGo; Taxi Group; Taxi G7; inDrive|InDrive; Taxi Thành Công; Taxi Hà Nội Group
D: Đi Chung; Taxi Phương Trang|Phương Trang

# Kể tên một ví điện tử hoặc ứng dụng thanh toán ở Việt Nam
P: MoMo; ZaloPay; VNPay; ShopeePay
S: Viettel Money|ViettelPay; Apple Pay; Google Pay|Google Wallet; Samsung Pay; Moca; Payoo
R: VNPT Money|VNPT Pay; AirPay; VTC Pay; Ví Việt; Foxpay; Galaxy Pay; Kredivo; Fundiin
D: SmartPay; Ngân Lượng; Bảo Kim; 9Pay; MobiFone Money|MobiMoney

# Kể tên một sàn thương mại điện tử hoặc web mua sắm từng hoạt động ở Việt Nam
P: Shopee; Lazada; Tiki; TikTok Shop
S: Sendo; Chợ Tốt; Facebook Marketplace; Thế Giới Di Động; Temu; Amazon
R: Adayroi; Lotte.vn; Vatgia|Vật Giá; 5giây; Muachung; Hotdeal; Zalora; Leflair
D: Yes24; Cungmua; Nhommua; Enbac|Én Bạc; Rongbay|Rồng Bay

# Kể tên một mạng xã hội hoặc ứng dụng nhắn tin người Việt hay dùng
P: Facebook; Zalo; TikTok; Messenger; Instagram
S: Threads; Telegram; Discord; Locket; X|Twitter; YouTube; Viber; Pinterest
R: Lemon8; Snapchat; BeReal; Reddit; LinkedIn; Skype; WeChat; Line; KakaoTalk
D: Yahoo Messenger|Yahoo; Zing Me; Tumblr; Lotus; Gapo; Mocha; Yay; Tinder; Bumble; Tango
K: Go.vn; Tamtay|Tamtay.vn; Cyworld

# Kể tên một nhà mạng di động từng hoặc đang hoạt động ở Việt Nam
P: Viettel; Vinaphone; MobiFone
S: Vietnamobile; Gmobile|Gtel; Itel; Beeline
R: S-Fone; Reddi; Saymee; Local; EVNTelecom|E-Mobile
D: HT Mobile

# Kể tên một ngân hàng ở Việt Nam
P: Vietcombank|VCB; Techcombank|TCB; BIDV; VietinBank; Agribank; MB|MB Bank|Quân đội
S: ACB|Á Châu; VPBank; TPBank; Sacombank; HDBank; VIB; SHB
R: OCB|Phương Đông; MSB|Hàng Hải; SeABank|Đông Nam Á; Eximbank; LPBank|LienVietPostBank|Lộc Phát; Nam A Bank|Nam Á; Bac A Bank|Bắc Á; ABBANK|An Bình; Cake|Cake by VPBank; Timo
D: BVBank|Bản Việt|Viet Capital; Kienlongbank|Kiên Long; PGBank|PG Bank; VietABank|Việt Á; Saigonbank; NCB|Quốc Dân; GPBank; OceanBank|MBV; CBBank|VCBNeo; BaoViet Bank|Bảo Việt; Vikki|Vikki Bank; Shinhan Bank|Shinhan; HSBC; Standard Chartered
K: VRB|Việt Nga; Indovina|IVB

# Kể tên một hãng hàng không của Việt Nam (đang hoặc từng bay)
P: Vietnam Airlines; Vietjet|Vietjet Air; Bamboo Airways|Bamboo
S: Pacific Airlines|Jetstar Pacific|Jetstar; Vietravel Airlines; VASCO
R: Sun PhuQuoc Airways|Sun Phu Quoc Airways; Air Mekong; Indochina Airlines
D: Vietstar Airlines; Hải Âu|Hai Au Aviation; Vietnam Air Services Company

# Kể tên một mẫu xe máy phổ biến ở Việt Nam
P: Honda Wave|Wave; Honda Vision|Vision; Honda SH|SH; Honda Air Blade|Air Blade|AB; Yamaha Exciter|Exciter
S: Honda Lead|Lead; Honda Dream|Dream; Honda Future|Future; Yamaha Sirius|Sirius; Honda Winner|Winner; Vespa; Yamaha Janus|Janus; Yamaha Grande|Grande; Honda Cub|Cub 50|Super Cub
R: Yamaha Jupiter|Jupiter; Yamaha Nouvo|Nouvo; Piaggio Liberty|Liberty; Honda Click|Click; Honda Vario|Vario; Honda PCX|PCX; Suzuki Raider|Raider; SYM Attila|Attila; Yamaha NVX|NVX; VinFast Klara|Klara; SH Mode; Wave Alpha
D: SYM Elegant|Elegant; SYM Galaxy|Galaxy; Suzuki Satria|Satria; Honda Sonic|Sonic; VinFast Evo200|Evo200; VinFast Feliz|Feliz; Yadea; Dat Bike Weaver|Dat Bike; Piaggio Medley|Medley; Suzuki Viva|Viva; Honda Spacy|Spacy; Yamaha FreeGo|FreeGo
K: SYM Angela|Angela; Honda @|Honda A còng

# Kể tên một cửa hàng tiện lợi hoặc chuỗi siêu thị mini ở Việt Nam
P: Circle K; FamilyMart; 7-Eleven|7 Eleven; GS25; Bách Hóa Xanh
S: WinMart+|WinMart Plus|VinMart+; Ministop; Co.op Food; Co.op Smile; B's mart
R: Satrafoods; Shop & Go|Shop and Go; Kingfoodmart
D: Lan Chi Mart

# Kể tên một siêu thị hoặc đại siêu thị ở Việt Nam
P: Co.opmart; Big C|GO!; Lotte Mart; Aeon; WinMart|VinMart
S: Emart; MM Mega Market|Metro; Bách Hóa Xanh; Co.op Xtra|Coop Xtra; Satra; Annam Gourmet
R: Lan Chi Mart; Hapro; Tops Market; Kingfoodmart; Auchan

# Kể tên một chuỗi đồ ăn nhanh có ở Việt Nam
P: KFC; Lotteria; Jollibee; McDonald's|McDonald; Popeyes
S: Burger King; Texas Chicken; Pizza Hut; Domino's|Domino's Pizza; The Pizza Company; Pizza 4P's; Subway
R: Al Fresco's; Dairy Queen; Carl's Jr.
D: Baskin Robbins; Gà Rán Bonchon|Bonchon; Yoshinoya; Marukame Udon

# Kể tên một chuỗi lẩu, nướng hoặc nhà hàng chuỗi mà giới trẻ hay đi
P: Haidilao; Manwah; Gogi House|Gogi; Sumo BBQ|Sumo
S: King BBQ; Hutong; Ashima; Lẩu Phan|Lẩu Phan; Seoul Garden; Tasaki BBQ; Pizza 4P's; Dookki|Dookki Tokbokki
R: Thai Express; Coca Suki|Coca; Vuvuzela
D: Sushi Tei; Hoàng Yến Buffet|Hoàng Yến

# Kể tên một ứng dụng hoặc trung tâm học tiếng Anh ở Việt Nam
P: Duolingo; ELSA Speak|ELSA; IELTS Fighter; ILA; Apollo
S: VUS; Wall Street English; British Council; IDP; Cake; Quizlet; Langmaster; Monkey|Monkey Junior; Prep; Ms Hoa|Ms Hoa TOEIC
R: Memrise; Busuu; Babbel; LingoDeer; Mochi Mochi|MochiMochi; TFlat; Laban Dictionary|Laban; Language Link; Yola; DOL English|DOL; Topica Native; Anh ngữ Việt Mỹ|VATC; Pasal; ACET; Ocean Edu; EF
D: Hello Chao; Tiếng Anh 123; ZIM|ZIM Academy; Smartcom; IELTS Vietop|Vietop; Anh Ngữ AMA|AMA; Hocmai; Topica; Tiếng Anh Mỗi Ngày; Lingokids

# Kể tên một tựa game online mà gen 8x, 9x Việt Nam từng chơi ở quán net
P: Võ Lâm Truyền Kỳ|Võ Lâm|VLTK; Đế Chế|Age of Empires|AOE; Liên Minh Huyền Thoại|LOL|Liên Minh; Đột Kích|CrossFire|CF; Audition|Au
S: Gunny; MU Online|MU; Boom Online|Boom; Gunbound; Counter-Strike|CS|Half-Life; Kiếm Thế; Dota; Maple Story|Nấm lùn; Ragnarok; FIFA Online|FO; Ngọc Rồng Online; Chinh Đồ
R: Võ Lâm 2; Tam Quốc Chí; Phong Thần; Avatar; Thiện Nữ; Cửu Âm Chân Kinh; Warcraft; Starcraft
D: 9Dragons|Cửu Long Tranh Bá; Silkroad|Con Đường Tơ Lụa; Priston Tale; Tây Du Ký; Thần Võ
K: Ever Planet

# Kể tên một game mobile mà giới trẻ Việt Nam hay chơi
P: Liên Quân Mobile|Liên Quân|Arena of Valor; Free Fire; PUBG Mobile|PUBG; Play Together; Tốc Chiến|Liên Minh Tốc Chiến|Wild Rift
S: Genshin Impact|Genshin; Flappy Bird; Candy Crush; Pokémon GO|Pokemon Go; Clash of Clans; Mobile Legends; Roblox; Minecraft; FC Online|FIFA Online 4; Subway Surfers
R: Clash Royale; Honkai Star Rail; Zing Play|ZingPlay|Tiến lên ZingPlay; Cờ tướng; Temple Run; Plants vs Zombies|Hoa quả nổi giận; Angry Birds; Among Us; Coin Master; Ludo; Ngọc Rồng Online
D: Gunny Mobi; Võ Lâm Truyền Kỳ Mobile|VLTK Mobile; Hay Day; Cookie Run; Stumble Guys; Brawl Stars; Arena Breakout; Blue Archive; Identity V
K: Sky: Children of the Light|Sky

# Kể tên một ca sĩ hoặc rapper Việt Nam được gen Z yêu thích
P: Sơn Tùng M-TP|Sơn Tùng; Đen|Đen Vâu; HIEUTHUHAI; Hoàng Thùy Linh; Mỹ Tâm
S: Hòa Minzy; Đức Phúc; Erik; Min; AMEE; tlinh; MONO; Vũ.; Soobin|Soobin Hoàng Sơn; Jack|J97; Bích Phương; Tóc Tiên; Đông Nhi; Hoàng Dũng; Grey D; Wren Evans; MCK|RPT MCK; Obito; Binz
R: Phương Ly; Orange; Suboi; Karik; Rhymastic; Andree Right Hand|Andree; B Ray; Low G; Tăng Duy Tân; Vũ Cát Tường; Trúc Nhân; Jsol; Quân A.P; Phan Mạnh Quỳnh; Hà Anh Tuấn; Văn Mai Hương; Chi Pu; Noo Phước Thịnh; Hương Tràm; Isaac; Negav; Pháo; Lyly; Thịnh Suy; Ngọt; Chillies; Da LAB; Wxrdie
D: Mỹ Anh; Kai Đinh; Lê Cát Trọng Lý; GDucky; Coldzy; 16 Typh|16Typh; Gonzo; Tez; Táo; Bùi Trường Linh; Madihu; Datmaniac; Liu Grace; Tage; RPT Orijinn

# Kể tên một bài hát của Sơn Tùng M-TP
P: Lạc trôi; Chạy ngay đi; Hãy trao cho anh; Nơi này có anh; Em của ngày hôm qua
S: Chúng ta không thuộc về nhau; Cơn mưa ngang qua; Âm thầm bên em; Muộn rồi mà sao còn; Có chắc yêu là đây; Chúng ta của hiện tại; Đừng làm trái tim anh đau; Buông đôi tay nhau ra; Khuôn mặt đáng thương
R: Anh sai rồi; Không phải dạng vừa đâu; Thái Bình mồ hôi rơi; Nắng ấm xa dần; Chắc ai đó sẽ về; Như ngày hôm qua; Making My Way; Một năm mới bình an
D: Ấn nút nhớ thả giấc mơ; Bình yên những phút giây; Remember Me; Cơn mưa xa dần; Tiến lên Việt Nam ơi

# Kể tên một bài hát của Đen (Đen Vâu)
P: Đưa nhau đi trốn; Lối nhỏ; Bài này chill phết; Mười năm; Trốn tìm
S: Hai triệu năm; Đi về nhà; Luôn yêu đời; Mang tiền về cho mẹ; Ai muốn nghe không; Nấu ăn cho em; Cô gái bàn bên; Một triệu like; Anh đếch cần gì nhiều ngoài em
R: Đi theo bóng mặt trời; Ta cứ đi cùng nhau; Đố em biết anh đang nghĩ gì; Trời hôm nay nhiều mây cực; Ngày khác lạ; Vị; Lộn xộn
D: Lộn xộn 2; Lộn xộn 3
K: Ngày lang thang; Cho tôi lang thang

# Kể tên một nhóm nhạc hoặc ban nhạc Việt Nam
P: Ngọt; Chillies; Da LAB; 365|365daband; HKT
S: Bức Tường; Microwave; Cá Hồi Hoang; Monstar; Lip B; Oplus; Mắt Ngọc; MTV; Uni5; Ngũ Cung
R: Thời Thanh Bình; Nhóm AC&M|AC&M; Quả Dưa Hấu; Mây Trắng; V.Music; The Men

# Kể tên một gameshow hoặc chương trình truyền hình thực tế Việt Nam
P: Rap Việt; Running Man Vietnam|Running Man; 2 Ngày 1 Đêm; Anh Trai Say Hi|Anh Trai Say Hi; Đường lên đỉnh Olympia|Olympia
S: Chị Đẹp Đạp Gió Rẽ Sóng|Chị Đẹp; Anh Trai Vượt Ngàn Chông Gai|Anh Tài; Giọng hát Việt|The Voice; Ai là triệu phú; Rung Chuông Vàng; Táo Quân|Gặp nhau cuối năm; King of Rap; Vietnam Idol; Nhanh như chớp; Người ấy là ai; Ơn giời cậu đây rồi
R: Sao Nhập Ngũ; Gặp nhau cuối tuần; Vietnam's Next Top Model|Next Top Model; The Face; Thách thức danh hài; Sing My Song; Giọng hát Việt nhí; Bạn muốn hẹn hò; Ca sĩ mặt nạ; Gương mặt thân quen; Hãy chọn giá đúng; Chung sức; Ký ức vui vẻ; Siêu trí tuệ Việt Nam
D: Vui cùng Hugo; Đấu trường 100; Kim tự tháp; Chiếc nón kỳ diệu; Trò chơi âm nhạc; Đuổi hình bắt chữ; Vượt lên chính mình; Chuông vàng vọng cổ; Thử thách cùng bước nhảy; Bước nhảy hoàn vũ; Cuộc đua kỳ thú|The Amazing Race
K: SV 96|SV96; Đường đến danh ca vọng cổ

# Kể tên một bộ phim điện ảnh Việt Nam
P: Bố già; Mai; Nhà bà Nữ; Lật mặt; Mắt biếc; Mưa đỏ
S: Hai Phượng; Em chưa 18; Tháng năm rực rỡ; Cô Ba Sài Gòn; Tôi thấy hoa vàng trên cỏ xanh; Đất rừng phương Nam; Kẻ ăn hồn; Địa đạo; Cám; Gái già lắm chiêu; Thanh Sói; Trạng Tí; Ròm; Tấm Cám chuyện chưa kể
R: Song Lang; Dòng máu anh hùng; Bẫy rồng; Siêu sao siêu ngố; Tèo Em; Chị Mười Ba; Người vợ cuối cùng; Quỷ cẩu; Tiệc trăng máu; Nghề siêu dễ; Ông ngoại tuổi 30
D: Cánh đồng bất tận; Áo lụa Hà Đông; Mùa len trâu; Chơi vơi; Đừng đốt; Hà Nội 12 ngày đêm; Bi, đừng sợ!; Ba mùa; Mùi đu đủ xanh; Xích lô; Thung lũng hoang vắng; Rừng thế mạng; Kẻ ẩn danh; Đêm tối rực rỡ
K: Bao giờ cho đến tháng Mười

# Kể tên một bộ phim hoạt hình hoặc truyện tranh tuổi thơ của 8x, 9x
P: Doraemon|Đô-rê-mon|Doremon; Thám tử lừng danh Conan|Conan; Dragon Ball|7 viên ngọc rồng|Bảy viên ngọc rồng; Tom và Jerry|Tom & Jerry; Pokémon|Pokemon
S: Thủy thủ Mặt Trăng|Sailor Moon; Shin cậu bé bút chì|Shin; Naruto; One Piece|Đảo hải tặc; Thần đồng đất Việt; Digimon; Yu-Gi-Oh!|Yugioh; Siêu nhân Gao; Tsubasa|Tsubasa giấc mơ sân cỏ; Slam Dunk; Inuyasha
R: Nhóc Maruko|Maruko; Bakugan; Beyblade|Con quay; Hunter x Hunter; Teletubbies; SpongeBob|Bọt biển; Ben 10; Totally Spies; Winx; Shaman King|Vua Pháp Thuật; Cardcaptor Sakura|Thủ lĩnh thẻ bài; Dũng sĩ Hesman|Hesman
D: Avatar|Tiết khí sư; Magic Kaito|Kaito Kid; Rurouni Kenshin|Lãng khách Kenshin; Doraemon bóng chày|Đội quân Doraemon
K: Siêu quậy Teppi|Teppi

# Kể tên một món đồ chơi hoặc trò giải trí tuổi thơ của 9x
P: Tamagotchi|Nuôi gà ảo|Gà ảo; Bắn bi|Bi; Con quay|Quay; Máy chơi game băng|Điện tử băng|Nintendo băng; Diều|Thả diều
S: Tazo; Yo-yo; Rubik; Búp bê Barbie|Barbie; Xe Tamiya|Tamiya; Lego; Gameboy; Beyblade; Súng nước; Bài Yu-Gi-Oh|Thẻ bài Yugioh; Đèn ông sao; Ô ăn quan; Chơi chuyền
R: Thẻ bài Pokémon; Hình dán|Sticker; Tò he; Đồng hồ Digimon|Digivice; Xe điều khiển; Đất nặn; Nhảy dây; PS1|PlayStation; Bóng bay; Bi ve
D: Ống thổi bong bóng xà phòng|Bong bóng xà phòng; Rubik con rắn|Rubik rắn; Máy chơi game cầm tay xếp gạch|Máy xếp gạch|Game xếp hình cầm tay; Súng bắn đạn nhựa|Súng nhựa; Bút 4 màu
K: Đá dế|Dế

# Kể tên một từ lóng của gen Z Việt Nam ~ Viết như cách hay gõ trên mạng
P: Toang; Chill; Crush; Flex; Khum|Không
S: U là trời; Gét gô|Let's go; Xu cà na|Xui; Ét o ét|SOS; Suy; Báo thủ; Slay; Mãi mận|Mãi mãi; Đu trend; Out trình|Ao trình; Keo lỳ; J z tr|Gì vậy trời; Cháy; Gu
R: Chằm Zn|Trầm cảm; Tới công chuyện; Ố dề|Oh yeah; Khét lẹt; Phông bạt; Ủa alo; Nyc|Người yêu cũ; Ghệ; Lầy|Lầy lội; Mõm; Ăn hành; Gạch đá; Cà khịa; Thả thính; Nhây
D: Pha ke|Fake; Rén; Ba chấm|...; Xỉu up xỉu down; Hết nước chấm; Ủa em; Ơ mây zing|Amazing; Gòi|Rồi; Mlem; Mắc cười

# Kể tên một YouTuber, streamer hoặc người sáng tạo nội dung Việt Nam
P: Độ Mixi|Mixi; PewPew; Cris Phan|Cris Devil Gamer; Quang Linh Vlogs|Quang Linh; Bà Tân Vlog|Bà Tân
S: ViruSs; Khoa Pug; Hậu Hoàng; Schannel; Thơ Nguyễn; MisThy; Linh Ngọc Đàm; Hưng Vlog
R: Bomman; Xemesis; Refund Gaming; Hà Linh Official|Hà Linh; Giang Ơi; Kairon; Sammy; Phong Cận|Phong Cận TV; Tiền Zombie v4; Nam Per; Lộc Fuho; Thầy Giáo Ba|Giáo Ba; Optimus
D: Kiên Hoàng; Fabo Nguyễn|Fabo

# Kể tên một cầu thủ bóng đá Việt Nam (đang hoặc từng khoác áo đội tuyển)
P: Quang Hải|Nguyễn Quang Hải; Công Phượng|Nguyễn Công Phượng; Văn Hậu|Đoàn Văn Hậu; Tiến Linh|Nguyễn Tiến Linh; Xuân Son|Nguyễn Xuân Son
S: Văn Lâm|Đặng Văn Lâm; Hoàng Đức|Nguyễn Hoàng Đức; Văn Toàn|Nguyễn Văn Toàn; Xuân Trường|Lương Xuân Trường; Hùng Dũng|Đỗ Hùng Dũng; Duy Mạnh|Đỗ Duy Mạnh; Tuấn Anh|Nguyễn Tuấn Anh; Văn Thanh|Vũ Văn Thanh; Bùi Tiến Dũng; Công Vinh|Lê Công Vinh; Đình Trọng|Trần Đình Trọng; Filip Nguyễn
R: Văn Quyết|Nguyễn Văn Quyết; Thành Lương|Phạm Thành Lương; Đình Bắc|Nguyễn Đình Bắc; Hai Long|Nguyễn Hai Long; Thành Chung|Nguyễn Thành Chung; Hồng Duy|Nguyễn Phong Hồng Duy; Văn Đức|Phan Văn Đức; Quế Ngọc Hải|Ngọc Hải; Tấn Tài|Hồ Tấn Tài; Minh Vương|Trần Minh Vương
D: Huỳnh Đức|Lê Huỳnh Đức; Hồng Sơn|Nguyễn Hồng Sơn; Văn Quyến|Phạm Văn Quyến

# Kể tên một huấn luyện viên từng dẫn dắt đội tuyển bóng đá nam Việt Nam
P: Park Hang-seo|Park; Philippe Troussier|Troussier; Kim Sang-sik|Kim
S: Alfred Riedl|Riedl; Henrique Calisto|Calisto; Miura Toshiya|Miura; Nguyễn Hữu Thắng|Hữu Thắng
R: Mai Đức Chung; Phan Thanh Hùng; Hoàng Văn Phúc; Karl-Heinz Weigang|Weigang
D: Christian Letard|Letard

# Kể tên một nhóm nhạc K-pop được fan Việt Nam yêu thích
P: BTS; BLACKPINK; TWICE; BIGBANG|Big Bang; EXO
S: NewJeans; SEVENTEEN; Stray Kids; aespa; IVE; LE SSERAFIM; Red Velvet; Super Junior|SuJu; Girls' Generation|SNSD; T-ara; 2NE1; SHINee; NCT; ITZY; (G)I-DLE|G Idle|i-dle
R: GOT7; ENHYPEN; TXT|Tomorrow X Together; ATEEZ; Wonder Girls; KARA; MAMAMOO; iKON; WINNER; Apink; SISTAR; MOMOLAND; BABYMONSTER; ILLIT; TREASURE; Monsta X; TVXQ|DBSK|Dong Bang Shin Ki
D: KISS OF LIFE; ZEROBASEONE|ZB1; BOYNEXTDOOR; RIIZE; Kep1er; fromis_9; Oh My Girl; VIXX; B.A.P; INFINITE; BTOB; U-KISS; SS501; 4MINUTE; f(x); miss A; After School
K: Brown Eyed Girls; Rainbow; Secret

# Kể tên một bộ phận hoặc chức năng của ứng dụng Zalo, Facebook hay TikTok mà bạn hay dùng ~ Ví dụ: Story, Reels
P: Story|Tin; Reels; Livestream|Live; Bình luận|Comment; Like|Thả tim
S: Nhóm|Group; Fanpage|Trang; Marketplace; Messenger; Hashtag; Tag|Gắn thẻ; Chia sẻ|Share; Tin nhắn|Inbox; Duet; Thả cảm xúc|Reaction
R: Nhật ký|Timeline; Kỷ niệm|Memories; Zalo Cloud|Cloud của tôi; Bài viết ghim|Ghim; Danh sách bạn bè thân|Bạn thân; Chế độ tối|Dark mode; Avatar Frame|Khung avatar; Gửi file; Tạo poll|Bình chọn; Video call|Gọi video
D: QR Code|Quét mã QR; Tin nhắn tự xóa; Ẩn trò chuyện; Fyp|For You|Dành cho bạn; Stitch; TikTok Shop; Bộ lọc|Filter; Hiệu ứng|Effect; Zalo Official Account|OA; Sticker; Lưu trữ|Archive
K: Nhắc hẹn Zalo|Nhắc hẹn; Zalo Mini App|Mini App

# Kể tên một địa điểm du lịch hoặc check-in nổi tiếng ở Đà Lạt
P: Hồ Xuân Hương; Chợ Đà Lạt; Langbiang|Lang Biang; Thung lũng Tình Yêu; Quảng trường Lâm Viên
S: Ga Đà Lạt; Dinh Bảo Đại; Nhà thờ Con Gà; Crazy House|Biệt thự Hằng Nga|Ngôi nhà điên; Thác Datanla; Hồ Tuyền Lâm; Thiền viện Trúc Lâm; Đồi chè Cầu Đất; Đồi Mộng Mơ; Vườn hoa thành phố
R: Thác Pongour; Thác Prenn; Đồi thông Hai Mộ; Hồ Than Thở; Puppy Farm; Quê Garden; Đường hầm điêu khắc; Chùa Linh Phước|Chùa Ve Chai; Mê Linh Coffee Garden|Mê Linh; Đồi cỏ hồng; Đỉnh Bidoup|Bidoup; Hồ Đa Thiện
D: Làng Cù Lần; Thác Voi; Thác Cam Ly; Đồi Robin; Viện Pasteur Đà Lạt; Dinh 1; Cánh đồng hoa Cẩm Tú Cầu|Cẩm Tú Cầu
K: Thánh thất Cao Đài Đà Lạt; Hồ Chiến Thắng

# Kể tên một hòn đảo ở Việt Nam có thể đi du lịch ~ Đảo càng ít người biết càng hiếm
P: Phú Quốc; Côn Đảo|Côn Sơn; Lý Sơn; Cát Bà
S: Cô Tô; Nam Du; Bình Ba; Cù Lao Chàm; Phú Quý; Quan Lạn; Hòn Tre; Hòn Mun; Bình Hưng; Hòn Sơn
R: Hòn Lao|Đảo Khỉ; Cồn Cỏ; Bạch Long Vĩ; Cù Lao Xanh; Hòn Khoai; Thổ Chu; Minh Châu; Vân Đồn; Điệp Sơn; Hòn Thơm; Hòn Nội; Hòn Rùa
D: Cái Chiên; Thanh Lân; Hòn Dấu; Bích Đầm; Hải Tặc|Quần đảo Hải Tặc; Hòn Nghệ

# Kể tên một con đường hoặc phố nổi tiếng ở trung tâm Sài Gòn (quận 1, quận 3 cũ)
P: Nguyễn Huệ|Phố đi bộ Nguyễn Huệ; Bùi Viện|Phố Tây Bùi Viện; Đồng Khởi; Lê Lợi; Hàm Nghi
S: Phạm Ngũ Lão; Lê Duẩn; Nam Kỳ Khởi Nghĩa; Hai Bà Trưng; Pasteur; Nguyễn Du; Lý Tự Trọng; Nguyễn Thị Minh Khai; Trần Hưng Đạo; Võ Văn Tần; Cách Mạng Tháng Tám; Điện Biên Phủ
R: Đề Thám; Cô Giang; Calmette; Yersin; Tôn Đức Thắng; Lê Thánh Tôn; Mạc Đĩnh Chi; Đinh Tiên Hoàng; Thi Sách; Hồ Tùng Mậu; Nguyễn Trãi; Nguyễn Đình Chiểu; Trần Quốc Thảo; Kỳ Đồng; Bà Huyện Thanh Quan; Tú Xương
D: Ký Con; Thái Văn Lung; Đông Du; Mạc Thị Bưởi; Ngô Đức Kế; Nguyễn Thái Bình; Tôn Thất Thiệp; Cô Bắc; Nguyễn Văn Chiêm; Huỳnh Thúc Kháng; Hồ Huấn Nghiệp; Trương Định; Ngô Thời Nhiệm
K: Nguyễn Siêu; Phạm Viết Chánh

# Kể tên một loại bánh mì kẹp hoặc nhân bánh mì ở Việt Nam
P: Bánh mì thịt|Thịt; Bánh mì pate|Pate|Pa tê; Bánh mì trứng|Trứng ốp la; Bánh mì chả|Chả lụa; Bánh mì xíu mại|Xíu mại
S: Bánh mì heo quay|Heo quay; Bánh mì gà|Gà; Bánh mì bì|Bì; Bánh mì chả cá|Chả cá; Bánh mì xá xíu|Xá xíu; Bánh mì thịt nướng|Thịt nướng; Bánh mì xúc xích|Xúc xích; Bánh mì bơ sữa|Bơ sữa
R: Bánh mì que; Bánh mì chảo; Bánh mì phá lấu|Phá lấu; Bánh mì ốp la; Bánh mì cá mòi|Cá mòi; Bánh mì bò kho|Bò kho; Bánh mì kẹp kem; Bánh mì nem nướng|Nem nướng; Bánh mì gà xé|Gà xé; Bánh mì chả cá Nha Trang
D: Bánh mì Phượng; Bánh mì Huỳnh Hoa|Huỳnh Hoa; Bánh mì cay Hải Phòng|Bánh mì cay; Bánh mì lòng|Lòng; Bánh mì dăm bông|Dăm bông|Jambon; Bánh mì ruốc|Chà bông|Ruốc; Bánh mì thịt nguội|Thịt nguội; Bánh mì sốt vang; Bánh mì gan; Bánh mì mắm ruốc; Bánh mì nướng muối ớt
K: Bánh mì chấm sữa

# Kể tên một món nhậu hoặc món ăn kèm bia ở Việt Nam
P: Lạc rang|Đậu phộng rang|Lạc; Nem chua; Mực nướng|Mực khô; Chân gà|Chân gà sả tắc; Ốc
S: Gà nướng; Lẩu; Nem rán|Chả giò; Khô bò; Bò lá lốt; Đậu phụ rán|Đậu hũ chiên; Ếch chiên; Tôm nướng; Ngao hấp|Nghêu hấp; Lòng nướng; Dê nướng|Dê
R: Sụn gà; Cánh gà chiên nước mắm|Cánh gà; Lòng lợn|Lòng heo; Tai heo|Tai lợn; Bò nhúng giấm; Khô mực; Cá khô; Hột vịt lộn; Ốc len xào dừa; Đậu bắp; Chả cá thác lác; Gỏi tai heo
D: Lẩu cá kèo; Chuột đồng nướng|Chuột đồng; Nhộng|Nhộng tằm; Ếch xào lăn; Bê thui; Dồi sụn; Tiết canh; Cháo lòng; Chân gà nướng
K: Cá lóc nướng trui|Cá lóc nướng; Ba khía

# Kể tên một loại bia bán ở Việt Nam
P: Tiger; Heineken; Sài Gòn|Bia Sài Gòn|Sài Gòn Xanh|Sài Gòn Đỏ|Sài Gòn Special; 333|Ba ba ba; Hà Nội|Bia Hà Nội
S: Larue; Huda; Budweiser; Sapporo; Halida; Trúc Bạch; Bia hơi; Strongbow; Carlsberg; Edelweiss; Corona; Hoegaarden
R: Bia Việt; Sư Tử Trắng; Tiger Crystal; Leffe; Blanc 1664|1664; San Miguel
D: Pasteur Street|Pasteur Street Brewing; Heart of Darkness; East West; Furbrew; BiaCraft; Lac Brewing

# Kể tên một ứng dụng giao đồ ăn từng hoặc đang hoạt động ở Việt Nam
P: GrabFood|Grab; ShopeeFood|Now; Be|beFood
S: Baemin; Gojek|GoFood; Loship
R: Foody; Vietnammm; Ahamove; Now.vn
D: Lozi

# Kể tên một nghề nghiệp mà gen Z mơ ước hoặc hay nhắc tới trên mạng
P: Tiktoker|TikToker; YouTuber; Streamer; KOL|KOC|Influencer; Lập trình viên|IT|Dev
S: Freelancer; Marketing; Content creator|Sáng tạo nội dung; Designer|Thiết kế đồ họa; Bác sĩ; Tiếp viên hàng không; Phi công; Data analyst|Phân tích dữ liệu; Idol; Diễn viên; Ca sĩ
R: Bán hàng online|Kinh doanh online; Affiliate; Game thủ chuyên nghiệp|Tuyển thủ eSports; Nhiếp ảnh gia; Barista; Makeup artist; Hướng dẫn viên du lịch; Kiến trúc sư; Nhà sáng lập startup|Founder; Product manager|PM; Digital nomad|Du mục kỹ thuật số; Tester
D: Dịch giả; Shipper; Tattoo artist|Thợ xăm; Florist|Cắm hoa; Podcaster; Livestreamer bán hàng|Chốt đơn; Copywriter; Quản lý cộng đồng|Community manager; Esports caster|Caster

# Kể tên một món đồ hoặc thói quen gắn với Tết của giới trẻ Việt Nam
P: Lì xì; Bánh chưng; Pháo hoa; Hoa mai; Hoa đào
S: Bánh tét; Mứt|Mứt Tết; Dưa hành; Giò lụa; Thịt kho hột vịt|Thịt kho tàu; Xông đất; Câu đối; Chúc Tết; Đi chùa; Áo dài; Hái lộc
R: Canh khổ qua; Cây quất|Quất; Táo Quân; Bao lì xì; Bánh kẹo; Hạt dưa; Đánh bài|Tiến lên; Lô tô; Cúng ông Công ông Táo; Dọn nhà; Về quê; Bầu cua|Bầu cua cá cọp
D: Cây nêu; Tranh Đông Hồ; Bánh in; Hoa cúc mâm xôi; Mâm ngũ quả; Chè kho; Thịt đông; Đi lễ đầu năm
K: Bánh tổ; Cành lộc

# Kể tên một mẫu điện thoại hoặc dòng điện thoại từng hot ở Việt Nam
P: iPhone; Samsung Galaxy|Galaxy; Nokia 1280|Nokia cục gạch|Nokia 1110i|Nokia; Oppo; Xiaomi
S: Vivo; Realme; Bphone; Vsmart; BlackBerry; Sony Xperia; Motorola Razr|Razr; Nokia N-series|Nokia N95; HTC; Nokia 6300; Samsung Galaxy Note|Galaxy Note
R: Mobiistar; Masstel; Q-Mobile; Itel; Huawei; Asus Zenfone|Zenfone; LG; Lenovo; Nokia Lumia|Lumia; Philips; Siemens; Sony Ericsson; Wiko; Tecno; Infinix; Honor
D: OnePlus; Meizu; Coolpad; Sharp; Alcatel
K: Vertu; Nokia 8800

# Kể tên một bãi biển hoặc thành phố biển giới trẻ hay đi du lịch
P: Vũng Tàu; Nha Trang; Đà Nẵng; Phú Quốc; Quy Nhơn
S: Mũi Né|Phan Thiết; Hội An|An Bàng; Sầm Sơn; Hạ Long; Cửa Lò; Côn Đảo; Hồ Tràm; Phú Yên|Tuy Hòa; Cam Ranh; Đồ Sơn; Lăng Cô
R: Long Hải; Ninh Chữ|Ninh Thuận; Bình Ba; Hải Tiến; Eo Gió; Cửa Đại; Thuận An; Hà Tiên; Mỹ Khê; Vĩnh Hy; Bãi Xép; Dốc Lết; Tuần Châu
D: Thiên Cầm; Hải Hòa; Quất Lâm; Vân Phong; Đại Lãnh; Bãi Dài; Cổ Thạch; Ba Động; Sa Huỳnh; Mỹ Khê (Quảng Ngãi); Bảo Ninh; Cảnh Dương
K: Quỳnh Phương

# Kể tên một thương hiệu thời trang hoặc giày dép Việt Nam (local brand)
P: Biti's; Routine; Owen; Việt Tiến; Yame|YaMe
S: Canifa; Ivy Moda|IVY moda; Ananas; Coolmate; Levents; Dirty Coins|DirtyCoins; SSStutter; Bad Habits; NEM; Elise; An Phước; Juno
R: Degrey; Hades; Torano; 5S Fashion; Aristino; Vascara; Blue Exchange; Ninomaxx; Thái Tuấn; Novelty; Gumac; Format; Seven.AM|Seven AM
D: Đông Hải|Giày Đông Hải; Hunter (Biti's); Sixdo; ICONDENIM; Highway Menswear
K: Thượng Đình|Giày Thượng Đình

# Kể tên một chuỗi bán điện thoại, máy tính, điện máy ở Việt Nam
P: Thế Giới Di Động|TGDĐ; FPT Shop; CellphoneS; Điện Máy Xanh; Hoàng Hà Mobile
S: Di Động Việt; Nguyễn Kim; Phong Vũ; GearVN; Viettel Store; Điện Máy Chợ Lớn; MediaMart; TopZone; ShopDunk
R: Pico; Minh Tuấn Mobile; Bạch Long Mobile; 24hStore; An Phát PC; Hà Nội Computer|HNC; Hacom; Nhật Cường Mobile; Điện máy HC|HC; Viễn Thông A
D: Điện máy Thiên Hòa|Thiên Hòa; Tin Học Ngôi Sao

# Kể tên một bộ phim truyền hình Việt Nam khiến khán giả bàn tán
P: Về nhà đi con; Hương vị tình thân; Thương ngày nắng về; Người phán xử; Sống chung với mẹ chồng
S: Quỳnh búp bê; Cả một đời ân oán; Hoa hồng trên ngực trái; Đi qua mùa hạ; Gạo nếp gạo tẻ; Nhà trọ Balanha; Phía trước là bầu trời; Cô gái nhà người ta; Bão ngầm
R: Mùi ngò gai; Nhật ký Vàng Anh; Chạy án; Cảnh sát hình sự; Đất phương Nam; Hoa cỏ may; Đừng bắt em phải quên; Hãy nói lời yêu; Ngày ấy mình đã yêu; Đấu trí
D: Váy hồng tuổi 25; Những ngọn nến trong đêm; Ma làng; Đất và người; Bỗng dưng muốn khóc; Giai điệu tình yêu

# Kể tên một điểm đến hoặc tỉnh ở miền núi phía Bắc mà giới trẻ hay đi phượt
P: Sa Pa|Sapa; Hà Giang; Mộc Châu; Mù Cang Chải; Tà Xùa
S: Đồng Văn; Mã Pí Lèng; Cao Bằng|Thác Bản Giốc; Lạng Sơn|Mẫu Sơn; Pù Luông; Mai Châu; Ba Bể; Y Tý; Fansipan; Bắc Hà
R: Nho Quế|Sông Nho Quế; Hoàng Su Phì; Mèo Vạc; Du Già; Lùng Cúng; Bình Liêu; Ngọc Chiến; Sìn Hồ; Lảo Thẩn; Ta Chì Nhù|Tà Chì Nhù; Lai Châu|Ô Quy Hồ
D: Pha Luông; Putaleng; Nhìu Cồ San; Chiêu Lầu Thi; Khau Phạ; Pà Cò; Quản Bạ|Cổng Trời Quản Bạ; Tú Lệ; Mường Hum; Si Ma Cai
K: Thèn Pả

# Kể tên một món đặc sản Đà Nẵng, Hội An hoặc Huế
P: Mì Quảng; Cao lầu; Bún bò Huế; Cơm gà Hội An|Cơm gà; Bánh mì Phượng
S: Bánh tráng cuốn thịt heo; Bánh xèo; Bánh bèo; Bánh nậm; Bánh bột lọc; Cơm hến; Chè Huế; Bánh khoái; Bún mắm nêm; Gỏi cá Nam Ô; Bánh canh Nam Phổ; Mít trộn
R: Nem lụi; Bánh ít lá gai; Tré; Bê thui Cầu Mống; Bún chả cá Đà Nẵng|Bún chả cá; Bánh đập; Chè bột lọc heo quay; Bánh ướt thịt nướng; Bánh vạc|Hoa hồng trắng; Chè bắp Cẩm Nam
D: Cơm âm phủ; Tôm chua Huế|Tôm chua

# Kể tên một loại xe ô tô hoặc hãng xe mà người Việt hay nhắc tới
P: VinFast; Toyota; Honda; Hyundai; Kia; Mazda
S: Ford; Mercedes|Mercedes-Benz|Mẹc; BMW; Mitsubishi; Suzuki; Lexus; Porsche; Chevrolet; Nissan; Peugeot; Audi; Isuzu
R: Thaco; Volkswagen; Subaru; MG; Lamborghini; Ferrari; Rolls-Royce; Bentley; Land Rover|Range Rover; Volvo; Jeep; Tesla; BYD
D: Daewoo; Hongqi; Jaecoo|Omoda; Wuling; Haval; Chery; Geely; Skoda

# Kể tên một trang báo điện tử hoặc kênh tin tức Việt Nam
P: VnExpress; Tuổi Trẻ; Thanh Niên; Dân trí; Zing News|Znews|Tri Thức
S: VTV|VTV24; Kenh14|Kênh 14; 24h; Vietnamnet; Lao Động; Người Lao Động; Tiền Phong; Báo Mới; Soha; CafeF; Nhân Dân; VTC News|VTC
R: Pháp Luật TP.HCM|PLO; Sài Gòn Giải Phóng|SGGP; Thể thao 247; Bóng đá Plus|Bongdaplus; Vietcetera; Saostar; Tinh tế|Tinhte; Genk; Cafebiz; Afamily; Eva; Yan; Webthethao
D: Doisongphapluat; Giáo dục Việt Nam; Kinh tế Đô thị; An ninh Thủ đô; VOV; Vietnam News; Tạp chí Tia Sáng; Hoa Học Trò|HHT; Mực Tím

# Kể tên một siêu anh hùng hoặc nhân vật Marvel, DC mà gen Z hay nói tới
P: Người Sắt|Iron Man; Người Nhện|Spider-Man; Captain America; Thor; Batman
S: Superman; Hulk; Black Widow; Thanos; Doctor Strange; Black Panther; Loki; Deadpool; Wonder Woman; Joker; Scarlet Witch|Wanda; Ant-Man; Groot
R: Hawkeye; Vision; Captain Marvel; Aquaman; The Flash|Flash; Venom; Wolverine; Shang-Chi; Star-Lord; Rocket; Harley Quinn; Gamora; Nick Fury; Falcon; Winter Soldier|Bucky
D: Moon Knight; Daredevil; Green Lantern; Cyborg; Nebula; Drax; Mantis; Okoye; Shazam; Catwoman; Silver Surfer; Blade; Ghost Rider; Ms. Marvel; She-Hulk; Quicksilver
K: Squirrel Girl; Howard the Duck

# Kể tên một ứng dụng hoặc nền tảng xem phim, nghe nhạc ở Việt Nam
P: Netflix; YouTube; Spotify; FPT Play; Zing MP3
S: VieON; TV360; Apple Music; Galaxy Play; Disney+; NhacCuaTui|NCT; iQIYI; WeTV; Prime Video
R: K+; MyTV; Clip TV; SoundCloud; YouTube Music; Danet; POPS; FIM+; HBO Go; Viki; Bilibili; Keeng
D: VTVcab ON|ON Plus; Tidal; Deezer; Joox; Hulu; Apple TV+; Crunchyroll

# Kể tên một kiểu tóc hoặc trào lưu làm đẹp gen Z
P: Tóc layer|Layer; Tóc mullet|Mullet; Undercut; Mái thưa; Tóc nhuộm|Nhuộm
S: Uốn cụp|Tóc uốn cụp; Tóc tém; Two block; Side part|Rẽ ngôi; Tóc xoăn sóng nước|Sóng nước; Tóc bob; Highlight; Tóc đuôi sói|Wolf cut; Uốn Hàn Quốc|Uốn phồng; Duỗi
R: Buzz cut|Đầu đinh; Mohican; Tóc tết|Tết tóc; Tóc ombre|Ombre; Uốn con sâu|Uốn xoăn con sâu; Tóc mái bằng|Mái bằng; Nối tóc; Moi tóc|Nhuộm moi; Tóc hime|Hime cut; Tóc bạch kim|Bạch kim; Tóc 2 mái
D: Tóc dreadlocks; Tóc pixie; Tóc butterfly; Ivy League; Tóc mohawk; Tóc ép phồng chân|Ép phồng; Tóc quiff|Quiff; Tóc pompadour|Pompadour; Tóc Bowl cut|Tóc úp nồi; Tóc 7/3|7 3

# Kể tên một trào lưu mạng xã hội hoặc thử thách từng gây sốt ở Việt Nam
P: Ice Bucket Challenge|Dội nước đá; Ghen Cô Vy; Trend biến hình|Biến hình; Gangnam Style; Ăn mì cay|Mì cay 7 cấp độ
S: Hát nhép|Lip sync; Thử thách 10 năm|10 Year Challenge; Mukbang; Challenge chai nước|Bottle cap challenge; Planking|Nằm sấp; Thả tim; Check-in
R: Ghép mặt|Face swap; Filter già|FaceApp; Harlem Shake; Kiki Challenge
D: Ảnh Ghibli|Trend Ghibli; Trend Barbie; Labubu|Săn Labubu; Baby Three|Baby 3

# Kể tên một ngày lễ hoặc ngày đặc biệt mà giới trẻ Việt Nam hay quan tâm
P: Valentine|14/2|Lễ tình nhân; Tết Nguyên Đán|Tết; Giáng sinh|Noel; Trung thu; 8/3|Quốc tế Phụ nữ
S: 20/10|Ngày Phụ nữ Việt Nam; 20/11|Ngày Nhà giáo; 30/4; 2/9|Quốc khánh; Halloween; 1/6|Quốc tế Thiếu nhi; Black Friday; 11/11|Lễ Độc thân; Tết Dương lịch|Năm mới; Valentine trắng|14/3
R: Valentine đen|14/4; Lễ Vu Lan|Vu Lan; Rằm tháng Giêng; Ngày của Mẹ; Ngày của Cha; Ngày Gia đình Việt Nam|28/6; 26/3|Ngày thành lập Đoàn; Giỗ Tổ Hùng Vương|10/3 âm lịch; Ngày Cá tháng Tư|1/4; Thất tịch|Ngưu Lang Chức Nữ; Ngày Quốc tế Nam giới|19/11
D: Ngày Trái Đất|Giờ Trái Đất; Ngày Doanh nhân Việt Nam|13/10; Ngày Thầy thuốc|27/2; Ngày Báo chí|21/6; Ngày Sách Việt Nam|21/4; Tết Hàn thực|3/3 âm lịch; Tết Đoan Ngọ|5/5 âm lịch; Ngày Hạnh phúc|20/3
`;
