// Ngân hàng câu hỏi tiếng Việt (chủ đề Việt Nam). Tự soạn cho game này.
// Độ hiếm (tier) là ƯỚC LƯỢNG của người soạn theo độ phổ biến, KHÔNG phải số liệu người chơi thật.
// Cú pháp: mỗi câu bắt đầu bằng "# câu hỏi" (tuỳ chọn " ~ gợi ý"), rồi các dòng tier:
//   P = Plankton (ai cũng nghĩ ra), T = Too Clever (gần đúng / lách luật), S = Schooler, R = Rare,
//   D = Deep cut, K = One in a Krillion. Đáp án cách nhau bằng ";", tên gọi khác cách nhau bằng "|".
// Sau sáp nhập tỉnh năm 2025 (63 -> 34 tỉnh, thành), tên tỉnh CŨ vẫn được chấp nhận.
export default String.raw`
# Kể tên một tỉnh hoặc thành phố của Việt Nam (tên cũ trước 2025 cũng được) ~ 34 đơn vị mới hoặc 63 đơn vị cũ
P: Hà Nội; TP Hồ Chí Minh|Hồ Chí Minh|Sài Gòn|HCM|TPHCM; Đà Nẵng; Hải Phòng; Huế|Thừa Thiên Huế; Cần Thơ; Khánh Hòa|Nha Trang; Lâm Đồng|Đà Lạt; Quảng Ninh
S: Nghệ An; Thanh Hóa; Đồng Nai; Bình Dương; Bà Rịa Vũng Tàu|Vũng Tàu; Kiên Giang; An Giang; Quảng Nam; Lào Cai; Hải Dương; Nam Định; Thái Bình; Ninh Bình; Bắc Ninh; Quảng Bình; Bình Định; Phú Yên; Đắk Lắk; Gia Lai; Cà Mau; Hà Giang; Sơn La; Điện Biên; Tây Ninh; Long An; Tiền Giang; Bến Tre; Vĩnh Long; Đồng Tháp; Sóc Trăng; Bạc Liêu; Hà Tĩnh; Quảng Trị; Quảng Ngãi; Bình Thuận; Ninh Thuận; Kon Tum; Thái Nguyên; Phú Thọ; Vĩnh Phúc; Hưng Yên; Hòa Bình; Lạng Sơn; Cao Bằng; Tuyên Quang; Yên Bái
R: Bắc Giang; Bắc Kạn; Hà Nam; Lai Châu; Trà Vinh; Hậu Giang; Bình Phước; Đắk Nông
# Kể tên một món bún
P: bún chả; bún bò Huế|bún bò; bún riêu|bún riêu cua; bún đậu mắm tôm|bún đậu
S: bún thịt nướng; bún mắm; bún cá; bún ốc; bún mọc; bún thang; bún chả cá; bún bò Nam Bộ; bún ngan; bún măng vịt; bún hến
R: bún nước lèo; bún mắm nêm; bún sứa; bún cá rô đồng; bún tôm; bún vịt; bún chạo tôm
D: bún quậy; bún kèn; bún suông; bún bung; bún cù kỳ; bún dọc mùng
K: bún sườn sụn; bún cá Châu Đốc; bún mắm cua
# Kể tên một con sông ở Việt Nam
P: sông Hồng; sông Mê Kông|Cửu Long|Mekong; sông Sài Gòn; sông Hương; sông Đà
S: sông Đồng Nai; sông Thu Bồn; sông Mã; sông Lam|sông Cả; sông Hàn; sông Bạch Đằng; sông Tiền; sông Hậu; sông Thái Bình; sông Đuống; sông Lô; sông Cầu
R: sông Gâm; sông Chảy; sông Đáy; sông Nhuệ; sông Tô Lịch; sông Vàm Cỏ|Vàm Cỏ Đông|Vàm Cỏ Tây; sông Ba|sông Đà Rằng; sông Trà Khúc; sông Gianh; sông Bến Hải; sông Thạch Hãn; sông Kỳ Cùng; sông Thương; sông Lục Nam; sông Nho Quế
D: sông Kôn; sông Sê San; sông Srêpốk|Serepok; sông Bằng Giang; sông Kinh Thầy; sông Văn Úc; sông Luộc; sông Hiếu; sông Vu Gia; sông Ka Long; sông Bé
K: sông Đăk Bla; sông Nậm Mu; sông Gành Hào; sông Cái Lớn
# Kể tên một ngọn núi hoặc đỉnh núi ở Việt Nam
P: Fansipan|Phan Xi Păng; núi Bà Đen; Bà Nà|núi Chúa; Ngũ Hành Sơn|núi Non Nước
S: Ba Vì|Tản Viên; Yên Tử; Bạch Mã; Lang Biang|Langbiang; Tam Đảo; Sơn Trà; núi Sam; núi Cấm
R: Ngọc Linh; Pu Ta Leng|Putaleng; Tây Côn Lĩnh; Chư Yang Sin; Mẫu Sơn; Hàm Rồng; Lảo Thẩn; Tà Xùa; Bà Rá; Ky Quan San|Bạch Mộc Lương Tử
D: Pu Si Lung; Kiều Liêu Ti; Nhìu Cồ San; Chiêu Lầu Thi; Chư Mom Ray; Cô Tiên; Chư Nâm
K: Phu Hoạt; Rào Cỏ; Pu Xai Lai Leng
# Kể tên một hòn đảo hoặc quần đảo của Việt Nam
P: Phú Quốc; Côn Đảo|Côn Sơn; Cát Bà; Hoàng Sa; Trường Sa
S: Lý Sơn; Phú Quý; Cù Lao Chàm|Hòn Lao; Cô Tô; Nam Du; Bạch Long Vĩ; Hòn Tre
R: Hòn Sơn; Thổ Chu; Quan Lạn; Cồn Cỏ; Bình Ba; Bình Hưng; Ngọc Vừng; Vân Đồn|Cái Bầu; Hòn Khoai; Hòn Mun
D: Hòn Ngư; Minh Châu; Thanh Lân; Điệp Sơn; Hòn Dấu; Cù Lao Xanh; Hòn Nội; Hòn Thơm; Hòn Mê
K: Hòn Chuối; Hòn Đá Bạc; Song Tử Tây; Hòn Gió
# Kể tên một vị vua nhà Nguyễn
P: Gia Long; Bảo Đại; Minh Mạng|Minh Mệnh; Tự Đức
S: Hàm Nghi; Duy Tân; Khải Định; Thành Thái; Thiệu Trị
R: Đồng Khánh
D: Dục Đức; Hiệp Hòa; Kiến Phúc
T: Nguyễn Ánh; Nguyễn Huệ|Quang Trung
# Kể tên một triều đại hoặc nhà nước phong kiến trong lịch sử Việt Nam
P: nhà Lý; nhà Trần; nhà Nguyễn; nhà Lê|Hậu Lê|Lê sơ
S: nhà Hồ; nhà Đinh; nhà Tiền Lê; nhà Tây Sơn; nhà Mạc; nhà Ngô
R: nhà Lê trung hưng; Hồng Bàng|Văn Lang; Âu Lạc|nhà Thục; nhà Tiền Lý|Vạn Xuân; nhà Hậu Trần
D: họ Khúc; nhà Triệu|Nam Việt; Lê mạt
# Kể tên một danh tướng hoặc anh hùng chống ngoại xâm của Việt Nam
P: Trần Hưng Đạo|Trần Quốc Tuấn; Quang Trung|Nguyễn Huệ; Lê Lợi; Hai Bà Trưng|Trưng Trắc|Trưng Nhị; Võ Nguyên Giáp; Ngô Quyền
S: Lý Thường Kiệt; Bà Triệu|Triệu Thị Trinh; Lý Bí|Lý Nam Đế; Nguyễn Trãi; Trần Quang Khải; Phạm Ngũ Lão; Trần Bình Trọng; Lê Hoàn; Đinh Bộ Lĩnh; Nguyễn Trung Trực; Hoàng Hoa Thám
R: Mai Thúc Loan; Phùng Hưng; Trần Khánh Dư; Lê Lai; Bùi Thị Xuân; Trương Định; Phan Đình Phùng; Tôn Thất Thuyết; Triệu Quang Phục; Yết Kiêu; Dã Tượng; Trần Nhật Duật
D: Khúc Thừa Dụ; Dương Đình Nghệ; Lê Phụng Hiểu; Đinh Lễ; Nguyễn Chích; Trần Quang Diệu; Lý Tự Trọng; Trần Thủ Độ
K: Lê Khôi; Nguyễn Xí; Trần Nguyên Hãn
# Kể tên một lễ hội hoặc ngày Tết truyền thống ở Việt Nam
P: Tết Nguyên Đán|Tết; Trung Thu|Tết Trung Thu; Giỗ Tổ Hùng Vương|lễ hội Đền Hùng
S: lễ hội chùa Hương; hội Lim; hội Gióng; Tết Đoan Ngọ; Tết Hàn thực; lễ Vu Lan; Katê; Ok Om Bok; lễ hội Bà Chúa Xứ; Festival Huế
R: Chol Chnam Thmay; lễ hội Lồng Tồng; lễ hội Gầu Tào; lễ hội đâm trâu; lễ hội Cầu Ngư|Nghinh Ông; khai ấn đền Trần; lễ hội Yên Tử; chọi trâu Đồ Sơn; đua ghe ngo; lễ hội Phủ Dầy; lễ hội Côn Sơn Kiếp Bạc
D: lễ hội Nàng Hai; lễ cấp sắc; lễ hội Ramưwan|Ramadan Chăm; Tết Nhảy; lễ hội Kéo Ngủ; lễ hội Tịch điền; lễ hội đền Bà Triệu; lễ hội Cầu Bông
K: lễ hội Hoa Ban; lễ hội Lảu Then; lễ Pồn Pôông
# Kể tên một trong 54 dân tộc của Việt Nam
P: Kinh|Việt; H'Mông|Mông|Hmong; Thái; Tày; Mường; Khmer; Chăm; Hoa
S: Nùng; Dao; Ê Đê|Êđê|Rhade; Gia Rai|Jrai; Ba Na|Bahnar
R: Sán Dìu; Cơ Ho|K'Ho; Xơ Đăng; Hrê; Mnông|M'Nông; Thổ; Stiêng|X'tiêng; Khơ Mú|Khmu; Bru Vân Kiều|Vân Kiều; Cơ Tu; Giáy; Tà Ôi; Mạ; Sán Chay|Cao Lan; Ra Glai|Raglai; Lào; Hà Nhì; Chu Ru; Lô Lô
D: Giẻ Triêng; Co; Chơ Ro; Xinh Mun; Kháng; La Chí; Phù Lá; La Hủ; La Ha; Pà Thẻn; Chứt; Lự; Mảng; Cờ Lao; Bố Y; Cống; Ngái; Si La; Pu Péo
K: Rơ Măm; Brâu; Ơ Đu
# Kể tên một di sản Việt Nam được UNESCO ghi danh (vật thể, phi vật thể, tư liệu hoặc khu dự trữ sinh quyển)
P: vịnh Hạ Long; phố cổ Hội An|Hội An; cố đô Huế|quần thể di tích cố đô Huế; Phong Nha Kẻ Bàng|Phong Nha; quan họ|dân ca quan họ
S: thánh địa Mỹ Sơn|Mỹ Sơn; Hoàng thành Thăng Long; thành nhà Hồ; Tràng An; nhã nhạc cung đình Huế|nhã nhạc; cồng chiêng Tây Nguyên|không gian văn hóa cồng chiêng; ca trù; hội Gióng; đờn ca tài tử; hát xoan
R: ví giặm|dân ca ví giặm; tín ngưỡng thờ cúng Hùng Vương; kéo co; thờ Mẫu Tam phủ; bài chòi; thực hành Then; xòe Thái; mộc bản triều Nguyễn; bia tiến sĩ Văn Miếu|bia tiến sĩ; châu bản triều Nguyễn; Cần Giờ; Cát Tiên; quần đảo Cát Bà|Cát Bà
D: thơ văn trên kiến trúc cung đình Huế; mộc bản chùa Vĩnh Nghiêm; nghệ thuật làm gốm Chăm; châu thổ sông Hồng; Tây Nghệ An; Kiên Giang|khu dự trữ sinh quyển Kiên Giang; Cù Lao Chàm; mũi Cà Mau; Langbiang; Yên Tử Vĩnh Nghiêm Côn Sơn Kiếp Bạc
K: Kon Hà Nừng; Hoàng hoa sứ trình đồ
# Kể tên một loại trái cây được trồng phổ biến ở Việt Nam
P: xoài; chuối; sầu riêng; thanh long; mít; dừa; cam; bưởi; vải; nhãn; dưa hấu
S: chôm chôm; măng cụt; ổi; đu đủ; mãng cầu|na; vú sữa; khế; mận|roi; hồng xiêm|sapôchê|sa pô chê; sấu; chanh dây; quýt; hồng; bơ
R: bòn bon; dâu da; cóc; me; chùm ruột; sơ ri; thị; bình bát; lêkima|trứng gà; dâu tằm; mận hậu; táo mèo; nho Ninh Thuận|nho
D: sim; gùi; trâm; mắc cọp; cà na; quách; bần; hồng quân; dâu da xoan; chay; trứng cá|cherry Việt
K: quả móc mật; quả dổi; quả dọc
# Kể tên một loại bánh truyền thống của Việt Nam
P: bánh chưng; bánh mì; bánh xèo; bánh cuốn; bánh tét; bánh bao; bánh trung thu
S: bánh bèo; bánh bột lọc; bánh khọt; bánh căn; bánh da lợn; bánh đúc; bánh giò; bánh ít; bánh pía; bánh cốm; bánh gai; bánh phu thê|bánh xu xê; bánh tráng; bánh ướt; bánh hỏi
R: bánh bò; bánh tai heo; bánh khoai mì; bánh tằm; bánh nậm; bánh ram ít; bánh đậu xanh; bánh in; bánh khảo; bánh chuối; bánh giầy|bánh dày; bánh trôi; bánh chay; bánh khúc
D: bánh ú; bánh hồng; bánh thuẫn; bánh tổ; bánh it trần; bánh lá mơ; bánh nhãn; bánh cáy; bánh răng bừa; bánh lá dừa
K: bánh gù; bánh nổ; bánh ống lá dứa
# Kể tên một nhạc cụ dân tộc Việt Nam
P: đàn bầu; đàn tranh; sáo trúc|sáo; trống; cồng chiêng|cồng|chiêng
S: đàn nguyệt; đàn nhị; đàn đá; t'rưng|đàn t'rưng; khèn|khèn Mông; đàn tì bà; phách; mõ; đàn tam thập lục
R: đàn đáy; đàn tính; kèn bầu; sênh tiền; đàn klông pút|klông pút; đàn sến; đàn tam; kèn lá; đàn môi; tiêu
D: đàn goong; ta in; trống paranưng; kèn saranai; đàn chapi; tù và; đinh pá; cò ke
K: k'ni; ống nứa đinh tút
# Kể tên một tác phẩm văn học Việt Nam
P: Truyện Kiều|Đoạn trường tân thanh; Dế Mèn phiêu lưu ký; Tắt đèn; Chí Phèo; Lão Hạc; Số đỏ
S: Lục Vân Tiên; Vợ nhặt; Đất rừng phương Nam; Nỗi buồn chiến tranh; Tôi thấy hoa vàng trên cỏ xanh; Mắt biếc; Vợ chồng A Phủ; Hai đứa trẻ; Chinh phụ ngâm; Rừng xà nu; Những ngôi sao xa xôi; Chiếc thuyền ngoài xa
R: Cung oán ngâm khúc; Hoàng Lê nhất thống chí; Truyền kỳ mạn lục; Vang bóng một thời; Gánh hàng hoa; Đoạn tuyệt; Hồn bướm mơ tiên; Bỉ vỏ; Sống mòn; Bước đường cùng; Tuổi thơ dữ dội; Cánh đồng bất tận; Nhật ký Đặng Thùy Trâm; Bến không chồng
D: Thời xa vắng; Mảnh đất lắm người nhiều ma; Đất nước đứng lên; Truyện Tây Bắc; Nửa chừng xuân; Tố Tâm; Giông tố; Vỡ đê; Kép Tư Bền; Quan âm Thị Kính; Sơ kính tân trang
K: Hoa tiên; Phạm Công Cúc Hoa; Nhị độ mai
# Kể tên một nhà văn hoặc nhà thơ Việt Nam
P: Nguyễn Du; Hồ Xuân Hương; Nam Cao; Tố Hữu; Xuân Diệu; Nguyễn Nhật Ánh; Tô Hoài
S: Huy Cận; Hàn Mặc Tử; Nguyễn Tuân; Ngô Tất Tố; Vũ Trọng Phụng; Thạch Lam; Kim Lân; Nguyễn Đình Chiểu; Bà Huyện Thanh Quan; Nguyễn Khuyến; Tú Xương|Trần Tế Xương; Tản Đà; Chế Lan Viên; Xuân Quỳnh; Nguyễn Bính
R: Lưu Quang Vũ; Bảo Ninh; Nguyễn Huy Thiệp; Nguyễn Minh Châu; Đoàn Thị Điểm; Đặng Trần Côn; Nguyễn Gia Thiều; Cao Bá Quát; Nguyễn Công Trứ; Hồ Biểu Chánh; Sơn Nam; Đoàn Giỏi; Nguyễn Ngọc Tư; Quang Dũng; Phạm Tiến Duật; Thế Lữ; Nhất Linh; Khái Hưng; Lưu Trọng Lư
D: Ma Văn Kháng; Bằng Việt; Hoàng Ngọc Phách; Phạm Thái; Nguyễn Hữu Hào; Lê Quý Đôn; Nguyễn Khắc Viện; Vũ Bằng; Phùng Quán; Trần Đăng Khoa; Y Phương
K: Hồ Dzếnh; Đinh Hùng; Bích Khê
# Kể tên một món chè
P: chè đậu xanh; chè đậu đen|chè đỗ đen; chè ba màu; chè bưởi; chè khúc bạch; chè Thái; chè trôi nước
S: chè bắp; chè chuối; chè đậu đỏ; chè hạt sen; chè sương sa hạt lựu; chè khoai môn; chè bà ba; chè thập cẩm; chè đậu trắng
R: chè con ong; chè kho; chè sắn; chè cốm; chè mít; chè xôi nước; chè thạch; chè khoai lang; chè đậu ván
D: chè bột lọc heo quay|chè bột lọc bọc thịt quay; chè củ năng; chè nhãn nhục hạt sen; chè sâm bổ lượng; chè hột gà trà; chè bánh lọt; chè khoai dẻo
K: chè hột é; chè lam; chè cung đình
# Kể tên một hồ ở Việt Nam
P: hồ Gươm|hồ Hoàn Kiếm; hồ Tây; hồ Xuân Hương; hồ Ba Bể
S: hồ Thác Bà; hồ Trị An; hồ Dầu Tiếng; hồ Núi Cốc; hồ Tuyền Lâm; hồ Lắk; hồ Hòa Bình; hồ Trúc Bạch; hồ Thiền Quang; hồ Đại Lải
R: hồ Đồng Mô; hồ Suối Hai; Biển Hồ|hồ Tơ Nưng; hồ Thang Hen; hồ Pá Khoang; hồ Na Hang; hồ Kẻ Gỗ; hồ Yaly|Ya Ly; hồ Phú Ninh; Bàu Trắng; hồ Than Thở
D: hồ Ea Kao; hồ Ea Súp; hồ Cấm Sơn; hồ Hòa Trung; hồ Quan Sơn; hồ Ba Khan; hồ Tiền Phong; hồ Đá Bàn
K: hồ Noong; hồ Ao Châu
# Kể tên một con đèo ở Việt Nam
P: đèo Hải Vân; đèo Mã Pí Lèng; đèo Ô Quy Hồ
S: đèo Khau Phạ; đèo Pha Đin; đèo Bảo Lộc; đèo Prenn; đèo Cù Mông; đèo Ngoạn Mục|đèo Sông Pha; đèo Lò Xo; đèo Ngang
R: đèo Cả; đèo Mimosa; đèo Khánh Lê; đèo Thung Khe; đèo Đá Đẽo; đèo Mẹ Bồng Con; đèo Gió; đèo Tam Điệp; đèo Lũng Lô; đèo Phượng Hoàng
D: đèo Chúa; đèo Khau Cốc Chà; đèo Mã Phục; đèo Hòa Bình; đèo An Khê; đèo Violak; đèo Chuối; đèo Sài Hồ
K: đèo Bụt Sơn; đèo Long Đại; đèo Kẽm Trống
# Kể tên một vườn quốc gia ở Việt Nam
P: Cúc Phương; Cát Tiên; Phong Nha Kẻ Bàng; Bạch Mã; Ba Vì
S: Tam Đảo; Côn Đảo; Phú Quốc; Ba Bể; Hoàng Liên; Yok Đôn; Bidoup Núi Bà; U Minh Thượng; Tràm Chim; Cát Bà; Bái Tử Long
R: U Minh Hạ; Mũi Cà Mau; Xuân Thủy; Pù Mát; Vũ Quang; Bến En; Chư Yang Sin; Chư Mom Ray; Kon Ka Kinh; Lò Gò Xa Mát; Bù Gia Mập; Núi Chúa
D: Phước Bình; Xuân Sơn; Du Già Cao nguyên đá Đồng Văn|Du Già; Phia Oắc Phia Đén; Tà Đùng; Sông Thanh; Phong Điền; Xuân Liên
# Kể tên một bãi biển ở Việt Nam
P: Mỹ Khê; Nha Trang|bãi biển Nha Trang; Vũng Tàu|Bãi Sau|Bãi Trước; Sầm Sơn; Mũi Né; Đồ Sơn
S: Cửa Lò; Lăng Cô; Non Nước; An Bàng; Bãi Dài; Bãi Sao; Kỳ Co; Quy Nhơn; Hồ Tràm; Long Hải; Cửa Đại; Bãi Cháy; Thuận An
R: Thiên Cầm; Nhật Lệ; Vĩnh Hy; Ninh Chữ; Dốc Lết; Bãi Xép; Trà Cổ; Hải Tiến; Quỳnh Nghĩa; Hải Hòa; Mỹ Khê Quảng Ngãi; Tuy Phong
D: Hòn Rơm; Bãi Môn; Bãi Ông Lang; Kê Gà; Cửa Tùng; Cảnh Dương; Bình Tiên; Phương Mai
K: Bãi Rạng; Hòn Bà; Bãi Nồm
# Kể tên một con cầu nổi tiếng ở Việt Nam
P: cầu Long Biên; cầu Rồng; cầu Vàng; cầu Cần Thơ; cầu Mỹ Thuận; cầu Nhật Tân; cầu Trường Tiền
S: cầu Thăng Long; cầu Chương Dương; cầu sông Hàn; cầu Thủ Thiêm; cầu Phú Mỹ; cầu Bãi Cháy; cầu Rạch Miễu; cầu Thê Húc; Chùa Cầu|cầu Nhật Bản; cầu Ánh Sao; cầu Vĩnh Tuy
R: cầu Hàm Luông; cầu Vàm Cống; cầu Cao Lãnh; cầu Trần Thị Lý; cầu Thuận Phước; cầu Cổ Chiên; cầu Tân Vũ Lạch Huyện; cầu Kiền; cầu Bính; cầu Tình Yêu; cầu Bình Lợi; cầu Mống; cầu Ông Lãnh
D: cầu Mỹ Lợi; cầu Hoàng Văn Thụ; cầu Đông Trù; cầu Hàm Rồng; cầu Bạch Đằng; cầu Sài Gòn; cầu Khánh Hội; cầu ngói Thanh Toàn
K: cầu Hiền Lương; cầu Thanh Trì; cầu Rạch Chiếc
# Kể tên một chợ nổi ở miền Tây
P: Cái Răng; Cái Bè
S: Ngã Bảy|Phụng Hiệp; Long Xuyên; Phong Điền; Ngã Năm
R: Trà Ôn; Châu Đốc; Cà Mau|chợ nổi Gành Hào
D: Vĩnh Thuận; Phước Thới
# Kể tên một con phố bắt đầu bằng chữ "Hàng" ở phố cổ Hà Nội
P: Hàng Bạc; Hàng Đào; Hàng Gai; Hàng Mã; Hàng Bông; Hàng Buồm; Hàng Ngang
S: Hàng Đường; Hàng Bè; Hàng Bồ; Hàng Chiếu; Hàng Mắm; Hàng Thiếc; Hàng Lược; Hàng Cót; Hàng Gà; Hàng Da; Hàng Trống; Hàng Bài; Hàng Khay; Hàng Quạt
R: Hàng Điếu; Hàng Bút; Hàng Than; Hàng Cân; Hàng Thùng; Hàng Muối; Hàng Hòm; Hàng Vải; Hàng Đồng; Hàng Chĩnh; Hàng Tre; Hàng Chai; Hàng Bún; Hàng Đậu; Hàng Mành; Hàng Giấy; Hàng Nón; Hàng Chuối
D: Hàng Rươi; Hàng Phèn; Hàng Cháo; Hàng Hành; Hàng Cá; Hàng Bột
# Kể tên một loại rau thơm hoặc rau gia vị của người Việt
P: rau mùi|ngò|ngò rí; húng quế; tía tô; hành lá|hành; rau răm; sả
S: kinh giới; thì là; ngò gai|mùi tàu; húng lủi|húng bạc hà; diếp cá|rau diếp cá; lá lốt; lá chanh; hẹ
R: rau đắng; lá mơ; lá é; húng chó; lá giang; ngò tây
D: mắc khén; lá móc mật; rau dăm|húng Láng; lá nhàu; lá sung; rau càng cua
K: hạt dổi; lá đinh lăng; rau sắng
# Kể tên một thức uống truyền thống hoặc đặc trưng của Việt Nam
P: cà phê sữa đá|cà phê sữa; trà đá; nước mía; trà chanh; cà phê trứng
S: bạc xỉu; cà phê muối; nước sâm; rượu cần; nước dừa; sữa đậu nành; trà sen; chè xanh|trà xanh; nước rau má; sinh tố bơ; rượu nếp
R: rượu ngô; nước sấu; sương sáo; rượu Bàu Đá; rượu Gò Đen; rượu mơ; rượu Làng Vân; cà phê cốt dừa; trà atisô|atiso; nước chanh muối
D: rượu Kim Sơn; rượu San Lùng; rượu Mẫu Sơn; nước mủ trôm; rượu Phú Lễ; trà shan tuyết; cà phê chồn|cà phê phân chồn
K: nước lá vối; rượu Xuân Thạnh; trà dây
# Kể tên một ngôi chùa nổi tiếng ở Việt Nam
P: chùa Một Cột; chùa Bái Đính; chùa Thiên Mụ; chùa Trấn Quốc; chùa Hương
S: chùa Bút Tháp; chùa Dâu; chùa Keo; chùa Tây Phương; chùa Vĩnh Nghiêm; chùa Ba Vàng; chùa Linh Ứng; chùa Tam Chúc; chùa Dơi; chùa Thầy; chùa Trúc Lâm|Thiền viện Trúc Lâm; chùa Phật Tích
R: chùa Giác Lâm; chùa Bửu Long; chùa Vĩnh Tràng; chùa Khleang; chùa Linh Phước; chùa Mía; chùa Bổ Đà; chùa Kim Liên; chùa Quán Sứ; chùa Hoằng Pháp; chùa Từ Hiếu; chùa Thiên Hưng
D: chùa Ông Núi; chùa Sùng Nghiêm; chùa Côn Sơn; chùa Hang (Trà Vinh)|chùa Hang; chùa Láng; chùa Bộc; chùa Chuông
K: chùa Phổ Minh; chùa Đọi Sơn
# Kể tên một truyện cổ tích hoặc truyền thuyết Việt Nam
P: Tấm Cám; Sọ Dừa; Thạch Sanh; Cây khế|Ăn khế trả vàng; Thánh Gióng; Sơn Tinh Thủy Tinh
S: Con Rồng cháu Tiên|Lạc Long Quân Âu Cơ; Bánh chưng bánh giầy; Sự tích dưa hấu|Mai An Tiêm; Cây tre trăm đốt; Sự tích Hồ Gươm; Sự tích trầu cau; Chử Đồng Tử; Sự tích chú Cuội|Chú Cuội; Mỵ Châu Trọng Thủy|An Dương Vương
R: Sự tích cây vú sữa; Sự tích Hòn Vọng Phu|Hòn Vọng Phu; Nàng tiên ốc; Thầy bói xem voi; Cóc kiện trời; Trí khôn của ta đây; Đeo nhạc cho mèo; Sự tích con muỗi; Sự tích chim quốc
D: Sự tích con khỉ; Tú Uyên Giáng Kiều; Từ Thức gặp tiên; Sự tích ông Táo|Táo quân; Lý Ông Trọng
K: Sự tích cái chổi; Sự tích con dã tràng; Sự tích chim đa đa
# Kể tên một trò chơi dân gian Việt Nam
P: ô ăn quan; kéo co; nhảy dây; bịt mắt bắt dê; thả diều; trốn tìm; đá cầu
S: rồng rắn lên mây; mèo đuổi chuột; đánh khăng; chơi chuyền; nhảy bao bố; cướp cờ; đi cà kheo; ném còn; đánh quay|đánh cù; bắn bi; nhảy lò cò; đánh đáo
R: chồng nụ chồng hoa; kéo cưa lừa xẻ; đập niêu; oẳn tù tì; chọi gà; tập tầm vông; dung dăng dung dẻ; lộn cầu vồng; nu na nu nống
D: đánh trỏng; đánh phết; thả đỉa ba ba; chơi ống thụt; đuổi bắt
K: chơi u; đánh trận giả; cờ người
# Kể tên một loài động vật quý hiếm có ở Việt Nam
P: hổ|hổ Đông Dương; voi|voi châu Á; gấu ngựa|gấu; tê tê; sao la
S: voọc chà vá chân nâu|voọc chà vá; bò tót; rùa Hồ Gươm|cụ rùa; sếu đầu đỏ; báo hoa mai; vượn đen má trắng; voọc Cát Bà|voọc đầu vàng; công; cá sấu Xiêm
R: mang Trường Sơn; voọc mông trắng; voọc mũi hếch; vượn cao vít; gà lôi lam mào trắng; gấu chó; mèo gấm; rái cá; trâu rừng; nai cà tông; cheo cheo
D: voọc chà vá chân xám; voọc chà vá chân đen; cầy vằn; bò xám; hươu vàng; trĩ sao; gà tiền mặt đỏ; cá cóc Tam Đảo; thỏ vằn Trường Sơn
K: mang lớn; cầy Tây Nguyên; khướu Ngọc Linh
# Kể tên một thương hiệu do người Việt sáng lập
P: Vinamilk; Viettel; VinFast; Trung Nguyên; Biti's; FPT; Vietnam Airlines
S: Vietjet; Thế Giới Di Động; Bia Sài Gòn|Sabeco; Vingroup; MoMo; Zalo; Bkav; Hòa Phát; Highlands Coffee; Kinh Đô; Phúc Long; PNJ
R: Thaco|Trường Hải; Vinacafe; Masan; Doji; The Coffee House; Kangaroo; Sunhouse; Điện Quang; Rạng Đông; Thiên Long; Mai Linh; Petrolimex; Tiki; Bamboo Airways; Chinsu
D: Hồng Hà; Vissan; Bitexco; Vinasoy; Cholimex; Bình Tiên
T: Hảo Hảo|Acecook; Shopee; Lazada
# Kể tên một loại xôi
P: xôi gấc; xôi xéo; xôi lạc|xôi đậu phộng; xôi gà; xôi mặn
S: xôi đỗ|xôi đậu xanh; xôi vò; xôi ngũ sắc; xôi lá cẩm|xôi nếp cẩm; xôi bắp|xôi ngô; xôi dừa; xôi sầu riêng; xôi mít
R: xôi khúc; xôi chiên phồng; xôi lá dứa; xôi đậu đen; xôi thịt kho; xôi pate; xôi trứng
D: xôi trứng kiến; xôi xíu mại; xôi cúc; xôi bồ câu; xôi nếp nương
K: xôi ếch; xôi chim
# Kể tên một người đỗ trạng nguyên trong lịch sử Việt Nam
P: Mạc Đĩnh Chi; Lương Thế Vinh; Nguyễn Hiền
S: Nguyễn Bỉnh Khiêm; Đào Sư Tích; Nguyễn Trực
R: Vũ Kiệt; Nguyễn Quang Bật; Nguyễn Đăng Đạo; Giáp Hải; Phạm Đôn Lễ; Nguyễn Kỳ
D: Trương Xán
T: Lê Văn Thịnh
# Kể tên một vịnh hoặc đầm phá ở Việt Nam
P: vịnh Hạ Long; vịnh Nha Trang; vịnh Lan Hạ
S: vịnh Bái Tử Long; vịnh Cam Ranh; vịnh Vân Phong; phá Tam Giang; đầm Thị Nại; vịnh Vĩnh Hy; vịnh Xuân Đài; đầm Ô Loan
R: vịnh Đà Nẵng; vịnh Chân Mây; đầm Lập An; đầm Cầu Hai; đầm Nại; vịnh Diễn Châu; vịnh Bắc Bộ; vịnh Thái Lan; đầm Trà Ổ; đầm Nước Mặn
D: vịnh Quy Nhơn; vịnh Phan Thiết; đầm Thủy Triều; đầm Sen; vịnh Rạch Giá; đầm Đông Hồ
K: đầm Châu Trúc; vịnh Dung Quất; vịnh Gành Rái
`;
