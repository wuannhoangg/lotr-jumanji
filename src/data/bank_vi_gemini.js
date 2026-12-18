// Dữ liệu Krillion tiếng Việt do Gemini tổng hợp (krillion_vn_dataset.zip và krillion_vn_dataset_v5.zip, người dùng gửi 17/12/2026),
// tạo bằng tools/build_vn_dives.mjs từ: krillion_vn_dives.json.
// ĐỘ HIẾM LÀ ƯỚC LƯỢNG CỦA GEMINI (file không ghi phương pháp, không phải số liệu người chơi thật).
// Chủ đề tạo bằng krillion_vn_pipeline.py (id auto_*) xếp hạng theo lượt xem vi.wikipedia 12 tháng.
// "# + câu hỏi" = thêm đáp án vào câu có sẵn trong bank_vi.js / bank_vi_genz.js / bank_vi_youtube.js. Xem DATA-VI.md.
export default String.raw`
// vn_food_032 (krillion_vn_dives.json)
# Kể tên một món ăn đặc trưng của Hà Nội ~ Tính các món ăn sáng, ăn chính, ăn vặt gắn liền với tên tuổi ẩm thực Hà Nội
P: Bún chả Hà Nội; Bún đậu mắm tôm; Chả cá Lã Vọng|cha ca; Cốm làng Vòng|com ha noi; Phở bò Hà Nội|pho ha noi
T: Bánh tôm Hồ Tây; Bún thang; Cà phê trứng; Phở cuốn Ngũ Xã|pho cuon
S: Bia hơi Hà Nội|bia hoi; Bánh cuốn Thanh Trì; Bánh cốm Hàng Than; Bánh gối; Bánh khúc (Xôi khúc)|Bánh khúc; Bánh đúc nóng; Bún dọc mùng; Bún ngan / Miến ngan|Bún ngan|Miến ngan; Bún riêu cua Hà Nội|bun rieu; Bún ốc (Bún ốc nguội)|Bún ốc|Bún ốc nguội; Cháo sườn sụn|chao suon; Kem Tràng Tiền; Miến lươn trộn / nước|Miến lươn trộn|nước|mien luon; Nem chua rán (Ngõ Tạm Thương)|Nem chua rán|Ngõ Tạm Thương; Nộm bò khô (Hồ Hoàn Kiếm)|Nộm bò khô|Hồ Hoàn Kiếm; Xôi xéo; Ô mai Hàng Đường|o mai
R: Bánh giò Đông Các; Bánh mì sốt vang; Bánh trôi tàu; Chân gà nướng Lý Văn Phúc; Chè sen long nhãn; Chả rươi Ô Quan Chưởng|cha ruoi; Nước sấu đá; Phở chiên phồng; Quẩy nóng; Tào phớ (Hoa nhài)|Tào phớ|Hoa nhài|nhai
D: Bánh chả; Bánh xu xê Hàng Than; Bánh đa kê; Chí mà phù; Kem thủy tạ; Lục tào xá
K: Xôi chè bà cốt

// vn_food_035 (krillion_vn_dives.json)
# Kể tên một loại bánh ngọt, kem hoặc món tráng miệng hiện đại/truyền thống phổ biến tại Việt Nam ~ Tính các món tráng miệng ngoài các món chè đã phổ biến riêng
P: Bánh flan (Caramen)|Bánh flan|Caramen; Kem Tràng Tiền; Rau câu dừa (Thạch dừa)|Rau câu dừa|Thạch dừa; Sữa chua nếp cẩm; Tàu hũ (Tào phớ)|Tàu hũ|Tào phớ
T: Hoa quả dầm (Trái cây tô)|Hoa quả dầm|Trái cây tô|qua dam trai cay to|qua dam; Kem bơ Đà Lạt|kem bo; Sữa chua mít
S: Bánh bò nướng; Bánh bông lan trứng muối; Bánh chuối hấp; Bánh chuối nướng; Bánh cốm; Bánh da lợn; Bánh khoai mì nướng; Bánh pía; Bánh su kem; Bánh đậu xanh; Chuối nếp nướng; Kem dừa Côn Đảo / Thái|Kem dừa Côn Đảo|Thái|kem dua; Kem xôi; Sữa chua trân châu Hạ Long|sua chua tran chau; Sữa chua đánh đá
R: Bánh bò thốt nốt; Bánh chuối chiên mè; Bánh kẹp cuốn; Bánh phu thê; Bánh tằm khoai mì; Bánh tổ ong (Bánh kẹp lá dứa)|Bánh tổ ong|Bánh kẹp lá dứa; Bánh đúc lá dứa (Bánh đúc ngọt)|Bánh đúc lá dứa|Bánh đúc ngọt; Kem ống tuổi thơ; Rau câu sơn thủy; Siro đá bào; Sương sáo (Thạch đen)|Sương sáo|Thạch đen; Sương sâm; Tàu hũ trân châu đường đen; Xôi xoài
D: Bánh bò rễ tre; Bánh gan; Bánh tai yến
K: Bánh phục linh (Bánh in bột năng)|Bánh phục linh|Bánh in bột năng; Bánh thuẫn nướng than|banh thuan

// vn_food_025 (krillion_vn_dives.json)
# Kể tên một loại trà đặc sản hoặc vùng trà nổi tiếng của Việt Nam ~ Tính các dòng trà chế biến và tên vùng nguyên liệu trà nổi tiếng tại Việt Nam
P: Trà Thái Nguyên (Tân Cương)|Trà Thái Nguyên|Tân Cương; Trà sen Tây Hồ; Trà Ô Long (Bảo Lộc / Mộc Châu)|Trà Ô Long|bao loc|moc chau
T: Trà Shan Tuyết cổ thụ|shan tuyet; Trà atiso (Đà Lạt)|Trà atiso|Đà Lạt; Trà hoa nhài (Trà lài)|Trà hoa nhài|Trà lài|tra nhai
S: Trà Suối Giàng (Yên Bái)|Trà Suối Giàng|Yên Bái; Trà Tà Xùa; Trà búp; Trà cung đình Huế|tra cung dinh; Trà gừng; Trà hoa cúc; Trà móc câu; Trà nõn tôm; Trà xanh (Chè tươi)|Trà xanh|Chè tươi; Trà đinh
R: Bạch trà (Bạch trà Shan Tuyết)|Bạch trà|Bạch trà Shan Tuyết; Hồng trà (Trà đen)|Hồng trà|Trà đen; Trà dây (Chè dây Cao Bằng)|Trà dây|Chè dây Cao Bằng; Trà giảo cổ lam; Trà hoa vàng (Ba Chẽ / Tam Đảo)|Trà hoa vàng|ba che|tam dao; Trà khổ qua rừng; Trà lá sen; Trà lá vối; Trà nhân trần; Trà phổ nhĩ Việt Nam; Trà sâm dứa
D: Trà La Bằng; Trà Phìn Hồ (Hà Giang)|Trà Phìn Hồ|Hà Giang; Trà ướp hoa bưởi|tra buoi; Trà ướp hoa ngâu|tra hoa ngau; Trà ướp hoa sói|tra hoa soi
K: Trà Bằng Phúc; Trà ống lam (Trà lam)|Trà ống lam|Trà lam

// vn_food_026 (krillion_vn_dives.json)
# Kể tên một món ăn nổi tiếng từ thịt bò trong ẩm thực Việt Nam ~ Tính các món chính, món nướng, món nước chế biến từ thịt bò phổ biến tại VN
P: Bò kho; Bò lúc lắc; Bò né; Bún bò Huế; Phở bò
T: Bò nhúng dấm; Bò nướng lá lốt|bo la lot; Bò tơ Củ Chi
S: Bò 7 món; Bò bít tết (kiểu Việt)|Bò bít tết|kiểu Việt; Bò bóp thấu; Bò cuốn bánh tráng; Bò nướng ngói; Bò nướng tảng; Bò sốt vang; Bò tái chanh; Bò xào hành cần|bo xao can toi; Bò xào thiên lý; Bún bò Nam Bộ; Chả bò Đà Nẵng; Nạm bò / Phá lấu bò|Nạm bò|Phá lấu bò
R: Bê thui Cầu Mống|be thui; Bò cuốn cải xanh; Bò cuốn mỡ chài; Bò hầm rau củ; Bò hầm tiêu xanh; Bò một nắng (Krông Pa / Phú Yên)|Bò một nắng|krong pa|phu yen; Bò nhúng mẻ; Bò nướng ống tre; Bò tơ Tây Ninh; Bò xào măng trúc; Gân bò dầm cóc / Gân bò trộn|Gân bò dầm cóc|Gân bò trộn|gan bo; Lòng bò nướng
D: Bò giàng (Thịt bò gác bếp)|Bò giàng|Thịt bò gác bếp; Bò kho mật mía; Bò nhúng ớt; Bò xào khế
K: Bò tái kiến đốt; Nậm pịa bò|nam pia

// vn_food_027 (krillion_vn_dives.json)
# Kể tên một món ăn nổi tiếng từ thịt gà hoặc thịt vịt trong ẩm thực Việt Nam ~ Tính các món chế biến từ gà, vịt, ngan phổ biến trong ẩm thực Việt Nam
P: Cháo vịt (Gỏi vịt)|Cháo vịt|Gỏi vịt; Cơm gà Hội An|com ga; Gà luộc lá chanh|ga luoc; Phở gà; Vịt quay (Vịt quay Lạng Sơn / Bắc Kinh)|Vịt quay|vit quay lang son|bac kinh
T: Gà không lối thoát; Gà nướng cơm lam; Gà tần thuốc bắc (Gà ác tiềm)|Gà tần thuốc bắc|Gà ác tiềm|ga tan; Vịt om sấu
S: Bún măng vịt; Bún ngan; Chân gà nướng; Chân gà sả tắc; Cơm gà xối mỡ; Gà hấp muối (Gà ủ muối)|Gà hấp muối|Gà ủ muối; Gà kho gừng; Gà kho sả ớt; Gà nướng muối ớt; Gà nướng mật ong; Gà nấu cari (Cà ri gà)|Gà nấu cari|Cà ri gà; Gà rang muối; Gỏi gà xé phay; Miến ngan; Vịt nướng chao; Vịt nấu chao (Cần Thơ)|Vịt nấu chao|Cần Thơ
R: Gà hấp lá chanh; Gà nướng đất sét (Gà ăn mày)|Gà nướng đất sét|Gà ăn mày; Gà nấu đông; Gà Đông Tảo (Chân gà Đông Tảo hầm)|Gà Đông Tảo|Chân gà Đông Tảo hầm; Gà đồi Yên Thế; Ngan cháy tỏi; Tiết canh vịt; Vịt kho gừng; Vịt nướng vân đình|vit van dinh; Vịt quay lá mắc mật|vit quay mac mat
D: Gà bóp rau răm; Gà chọi xào lăn / giả cầy|Gà chọi xào lăn|giả cầy|ga choi; Gà nướng lu; Vịt cỏ nướng mọi; Vịt xáo măng
K: Gà hấp bưởi; Vịt lộn um bầu

// vn_food_030 (krillion_vn_dives.json)
# Kể tên một món ăn đặc sản nổi tiếng của miền Tây Nam Bộ (Đồng bằng sông Cửu Long) ~ Tính các món ăn dân dã và đặc sản nổi tiếng của 13 tỉnh miền Tây (cũ)
P: Bánh pía Sóc Trăng; Bánh xèo miền Tây; Cá lóc nướng trui; Hủ tiếu Mỹ Tho; Lẩu mắm
T: Bún nước lèo; Kẹo dừa Bến Tre|keo dua; Lẩu cá linh bông điên điển|lau ca linh
S: Bánh bò thốt nốt; Bánh cống; Bánh tét lá cẩm; Bánh tằm bì; Bún cá Châu Đốc; Bún mắm; Bún quậy Phú Quốc|bun quay; Chuối nếp nướng; Chuột đồng nướng lu|chuot dong; Cá tai tượng chiên xù|ca tai tuong; Gỏi củ hũ dừa; Hủ tiếu Sa Đéc; Nem Lai Vung; Vịt nấu chao; Đuông dừa
R: Ba khía Rạch Gốc|ba khia; Bánh khọt miền Tây; Bánh lá dừa; Bánh phồng tôm Sa Giang|sa giang; Bánh tét Trà Cuôn; Bánh ống lá dứa; Bún kèn Hà Tiên / Phú Quốc|Bún kèn Hà Tiên|Phú Quốc; Bún suông Trà Vinh|bun suong; Cháo cá lóc rau đắng; Cơm tấm Long Xuyên; Gỏi sầu đâu cá sặc|goi sau dau; Lẩu cua đồng / Lẩu cù lao|Lẩu cua đồng|Lẩu cù lao; Mắm thái Châu Đốc
D: Bánh dừa Giồng Luông; Bánh phồng Sơn Đốc; Lẩu bần Phù Sa; Lẩu mắm U Minh
K: Bánh tráng Mỹ Lồng|my long; Bánh tầm cay Cà Mau|banh tam cay

// vn_food_031 (krillion_vn_dives.json)
# Kể tên một món ăn đặc sản nổi tiếng của vùng Tây Bắc hoặc Đông Bắc Việt Nam ~ Tính các món ăn truyền thống của các tỉnh miền núi phía Bắc
P: Cơm lam; Lợn cắp nách (Lợn mán nướng)|Lợn cắp nách|Lợn mán nướng|lon man; Thắng cố; Thịt trâu gác bếp|trau gac bep
T: Cháo ấu tẩu; Pa pỉnh tộp (Cá nướng gập)|Pa pỉnh tộp|Cá nướng gập; Phở chua Lạng Sơn|pho chua; Xôi ngũ sắc
S: Bánh chưng gù; Bánh cuốn Cao Bằng (Bánh cuốn trứng)|Bánh cuốn Cao Bằng|Bánh cuốn trứng; Bánh tam giác mạch; Bê chao Mộc Châu|be chao; Chẩm chéo; Lạp xưởng gác bếp|lap xuong hun khoi; Lẩu cá hồi / Cá tầm Sa Pa|Lẩu cá hồi|Cá tầm Sa Pa|lau ca tam; Mèn mén; Nậm pịa; Rượu ngô Bắc Hà; Rượu táo mèo; Vịt quay Lạng Sơn|vit quay mac mat
R: Bánh coóc mò; Bánh dày người Mông; Bánh khảo Cao Bằng; Gà nướng mắc khén; Gà đen H'Mông; Măng đắng nướng; Nộm hoa ban; Phở vịt quay Cao Bằng; Rêu đá nướng|reu da; Thịt chua Thanh Sơn (Phú Thọ)|Thịt chua Thanh Sơn|Phú Thọ|thit chua; Xôi trám đen; Xôi trứng kiến
D: Bánh ngải Lạng Sơn|banh ngai; Canh bon (Món bon người Thái)|Canh bon|Món bon người Thái; Chả rau đá / Cải mèo xào|Chả rau đá|Cải mèo xào|cai meo; Cá bống vùi tro; Nộm da trâu; Thịt lợn muối chua (Thịt ủ chua)|Thịt lợn muối chua|Thịt ủ chua
K: Bánh pẻng phạ; Nhộng ong rừng xào măng

// vn_genz_028 (krillion_vn_dives.json)
# Kể tên một dòng nhạc, thể loại hoặc khái niệm quen thuộc trong văn hóa âm nhạc & Rap Việt ~ Tính các thể loại nhạc phổ biến tại Việt Nam hoặc thuật ngữ chuyên môn quen thuộc trong Rap/V-Pop
P: Ballad|pop ballad; Bolero|nhac vang; Indie|nhac indie; Rap / Hip-Hop|Rap|Hip-Hop; V-Pop|nhac tre
T: EDM / Vinahouse|EDM|Vinahouse; Nhạc Trịnh; R&B; Underground|nhac underground
S: Acoustic; Cypher; Diss / Beef|Diss|Beef|nhac diss; Flow; Freestyle; Lo-fi; Melodic Rap|melodic; Nhạc Chế; Nhạc Hoa lời Việt; Nhạc Phim (OST)|Nhạc Phim|OST; Nhạc Tết; Nhạc Đỏ (Nhạc Cách Mạng)|Nhạc Đỏ|Nhạc Cách Mạng; Oldschool; Punchline; Rock Việt|rock; Trap
R: Boombap; Drill; Dân Ca Đương Đại; Fast Flow; Mixtape / EP|Mixtape; Newschool; Nhạc Audition / ITV|Nhạc Audition|ITV|nhac itv; Nhạc Học Trò; Nhạc Pháp lời Việt; One-hit Wonder; Storytelling; Wordplay|choi chu
D: Bossa Nova; City Pop; Double Rhyme (Vần Đôi)|Double Rhyme|Vần Đôi; Fact-check / Battle Rap|Fact-check|Battle Rap|rap battle; Funk; Jazz
K: Interlude; Pre-chorus / Bridge|Pre-chorus|Bridge

// vn_food_019 (krillion_vn_dives.json)
# Kể tên một món gỏi hoặc nộm nổi tiếng của Việt Nam ~ Tính các món gỏi/nộm trộn chua ngọt truyền thống và đặc sản vùng miền
P: Gỏi cuốn; Gỏi gà xé phay (Gỏi gà bắp cải)|Gỏi gà xé phay|Gỏi gà bắp cải|goi ga; Gỏi ngó sen tôm thịt|goi ngo sen; Nộm đu đủ bò khô (Gỏi khô bò)|Nộm đu đủ bò khô|Gỏi khô bò|nom bo kho|nom du du
T: Gỏi hoa chuối (Nộm hoa chuối)|Gỏi hoa chuối|Nộm hoa chuối|goi bap chuoi; Gỏi tai heo (Nộm tai heo)|Gỏi tai heo|Nộm tai heo; Gỏi xoài tôm khô (Gỏi xoài cá trê)|Gỏi xoài tôm khô|Gỏi xoài cá trê|goi xoai
S: Gỏi bò bóp thấu|bo bop thau; Gỏi bưởi tôm thịt|goi buoi; Gỏi chân gà rút xương|goi chan ga; Gỏi cuốn bò bía|bo bia; Gỏi cuốn tai heo; Gỏi cá Nam Ô; Gỏi cá mai; Gỏi cá trích Phú Quốc|goi ca trich; Gỏi củ hũ dừa|cu hu dua; Gỏi gà măng cụt|goi mang cut; Nộm rau muống; Nộm su hào cà rốt; Nộm sứa|goi sua
R: Gỏi ba khía; Gỏi cá nhệch; Gỏi lá Kon Tum|goi la; Gỏi mít non; Gỏi mực thái lan / Gỏi mực|Gỏi mực thái lan|Gỏi mực; Gỏi rau càng cua|rau cang cua; Gỏi sầu đâu (An Giang)|Gỏi sầu đâu|An Giang; Gỏi tiến vua|goi rau tien vua; Gỏi tép đồng bông điên điển|goi dien dien; Gỏi tôm thịt dưa leo; Nộm da trâu (Tây Bắc)|Nộm da trâu|Tây Bắc
D: Gỏi bồn bồn; Gỏi cá rò; Gỏi nhộng ong; Gỏi vả Huế|goi va; Nộm dọc mùng
K: Gỏi cá đục; Gỏi thanh trà

// vn_food_020 (krillion_vn_dives.json)
# Kể tên một món cháo phổ biến ở Việt Nam ~ Tính các món cháo ăn sáng, cháo khuya, cháo giải cảm và cháo đặc sản vùng miền
P: Cháo gà; Cháo lòng; Cháo sườn (Cháo sườn sụn)|Cháo sườn|Cháo sườn sụn; Cháo trắng hột vịt muối|chao trang; Cháo vịt
T: Cháo hành (Cháo giải cảm)|Cháo hành|Cháo giải cảm|chao tia to; Cháo hàu; Cháo lươn Nghệ An|chao luon; Cháo ếch Singapore (phổ biến tại VN)|Cháo ếch Singapore|phổ biến tại VN|chao ech
S: Cháo bò bằm|chao bo; Cháo bồ câu|chao chim; Cháo cua đồng / Cua biển|Cháo cua đồng|Cua biển|chao cua; Cháo cá lóc|chao ca; Cháo gỏi vịt; Cháo huyết; Cháo mực; Cháo nghêu (Cháo ngao)|Cháo nghêu|Cháo ngao; Cháo thịt bằm; Cháo trai; Cháo tôm; Cháo đậu xanh; Cháo đậu đen; Cháo đậu đỏ
R: Cháo bánh canh (Huế)|Cháo bánh canh|Huế; Cháo canh Quảng Bình|chao canh; Cháo cá chép; Cháo cá khoai; Cháo hoa; Cháo hến; Cháo lá dứa; Cháo nhum biển|chao nhum; Cháo ấu tẩu (Hà Giang)|Cháo ấu tẩu|Hà Giang; Cháo ốc
D: Cháo bột cá lóc; Cháo cá miền Tây (Cháo cá đắng)|Cháo cá miền Tây|Cháo cá đắng; Cháo cá tầm; Cháo nấm mối; Cháo rươi; Cháo sâm
K: Cháo cá bớp; Cháo còng

// vn_food_022 (krillion_vn_dives.json)
# Kể tên một loại rau xanh quen thuộc trong bữa ăn hằng ngày của người Việt ~ Không tính rau thơm gia vị (hành, ngò, tía tô...) chỉ tính các loại rau ăn lá, rau củ nấu canh/xào/luộc
P: Bắp cải; Rau cải ngọt (Cải xanh)|Rau cải ngọt|Cải xanh; Rau muống; Rau mồng tơi; Rau ngót
T: Rau dền; Rau lang (Đọt khoai lang)|Rau lang|Đọt khoai lang; Rau đay
S: Bí đao (Bí xanh)|Bí đao|Bí xanh; Bí đỏ (Bí rợ)|Bí đỏ|Bí rợ; Bông cải trắng (Súp lơ trắng)|Bông cải trắng|Súp lơ trắng; Bông cải xanh (Súp lơ xanh)|Bông cải xanh|Súp lơ xanh; Bầu|qua bau; Cải bó xôi (Rau chân vịt)|Cải bó xôi|Rau chân vịt; Cải bẹ xanh (Cải cay)|Cải bẹ xanh|Cải cay; Cải thìa (Cải chíp)|Cải thìa|Cải chíp; Cải thảo; Củ cải trắng; Khổ qua (Mướp đắng)|Khổ qua|Mướp đắng; Mướp hương|muop; Rau cần tây / Cần nước|Rau cần tây|Cần nước; Rau má; Su hào; Su su|ngon su su; Xà lách; Đậu bắp; Đậu que (Đậu cô ve)|Đậu que|Đậu cô ve; Đậu đũa
R: Bông bí; Bông so đũa; Bông điên điển; Cải cúc (Tần ô)|Cải cúc|Tần ô; Cải mèo; Hoa thiên lý|bong thien ly|thien ly; Kèo nèo; Rau bí (Ngọn bí)|Rau bí|Ngọn bí; Rau chùm ngây; Rau càng cua; Rau nhút (Rau rút)|Rau nhút|Rau rút; Rau tiến vua; Rau đắng
D: Bồn bồn; Rau bò khai; Rau dớn; Rau mầm đá (Sa Pa)|Rau mầm đá|Sa Pa; Rau sam; Rau sắng; Rau tầm bóp
K: Rau khúc; Rau tàu bay

// vn_food_023 (krillion_vn_dives.json)
# Kể tên một món ăn chay phổ biến tại Việt Nam ~ Tính các món chay truyền thống ngày rằm/mùng 1 và tại các quán cơm chay Việt Nam
P: Bún bò Huế chay|bun bo chay; Bún riêu chay; Cơm tấm chay|com chay; Phở chay; Đậu hũ chiên sả ớt (Đậu phụ rán)|Đậu hũ chiên sả ớt|Đậu phụ rán|dau hu chien
T: Chả giò chay (Nem rán chay)|Chả giò chay|Nem rán chay|nem chay; Gỏi cuốn chay; Nấm kho tiêu (Nấm rơm kho)|Nấm kho tiêu|Nấm rơm kho|nam kho
S: Bánh bao chay; Bánh chưng chay; Bánh mì chay; Bánh xèo chay; Bò kho chay; Canh chua chay; Canh khổ qua chay; Chả lụa chay; Cà ri chay; Hủ tiếu chay; Lẩu nấm chay|lau chay; Lẩu thái chay; Mì Quảng chay; Rau củ kho thập cẩm (Kho quẹt chay)|Rau củ kho thập cẩm|Kho quẹt chay|rau cu kho; Đậu hũ kho nấm; Đậu hũ sốt cà chua
R: Bánh bột lọc chay; Bì cuốn chay; Cháo nấm chay; Cà tím kho tộ / nướng mỡ hành chay|Cà tím kho tộ|nướng mỡ hành chay|ca tim kho; Gỏi ngó sen chay; Miến xào chay; Mì xào giòn chay; Mít non kho tộ|mit kho; Sườn non chay chiên nước mắm|suon non chay; Tàu hũ ky chiên giòn|tau hu ky
D: Bánh nậm chay; Chuối xanh om đậu chay; Nấm đùi gà nướng sa tế chay; Đậu hũ ky cuộn rong biển
K: Canh kiểm chay; Chả hoa chay

// vn_food_024 (krillion_vn_dives.json)
# Kể tên một loại rượu truyền thống hoặc rượu đặc sản địa phương của Việt Nam ~ Tính các loại rượu gạo, rượu nếp, rượu ngâm thảo mộc/trái cây đặc trưng các vùng miền VN
P: Rượu cần; Rượu nếp|ruou nep cai hoa vang; Rượu táo mèo; Rượu đế (Rượu gạo)|Rượu đế|Rượu gạo|ruou trang
T: Rượu Bàu Đá (Bình Định)|Rượu Bàu Đá|Bình Định; Rượu ngô (Bắc Hà / Hà Giang)|Rượu ngô|bac ha|ha giang; Rượu sim Phú Quốc
S: Rượu Gò Đen (Long An)|Rượu Gò Đen|Long An; Rượu Kim Sơn (Ninh Bình)|Rượu Kim Sơn|Ninh Bình; Rượu Phú Lễ (Bến Tre)|Rượu Phú Lễ|Bến Tre; Rượu ba kích; Rượu chuối hột; Rượu dừa Bến Tre; Rượu làng Vân (Bắc Giang)|Rượu làng Vân|Bắc Giang; Rượu mơ; Rượu mẫu sơn; Rượu nếp cẩm; Rượu sâm Ngọc Linh; Rượu vang Đà Lạt
R: Rượu Hang Chú (Sơn La)|Rượu Hang Chú|Sơn La; Rượu Hồng Đào (Quảng Nam)|Rượu Hồng Đào|Quảng Nam; Rượu Minh Mạng (Minh Mạng thang)|Rượu Minh Mạng|Minh Mạng thang; Rượu San Lùng (Lào Cai)|Rượu San Lùng|Lào Cai; Rượu Xuân Thạnh (Trà Vinh)|Rượu Xuân Thạnh|Trà Vinh; Rượu men lá (Bắc Kạn / Na Hang)|Rượu men lá|bac kan|na hang; Rượu mận (Mận hậu Mộc Châu)|Rượu mận|Mận hậu Mộc Châu; Rượu nếp Phú Lộc; Rượu sâu chít; Rượu đinh lăng
D: Rượu Cẩm Thủy; Rượu Làng Chuồn (Huế)|Rượu Làng Chuồn|Huế; Rượu Quán Đế (Phú Yên)|Rượu Quán Đế|Phú Yên; Rượu Thanh Kim; Rượu Đá Bạc
K: Rượu cần Y Miên; Rượu thóc Lục Nà

// vn_food_016 (krillion_vn_dives.json)
# Kể tên một loại giò, chả hoặc nem trong ẩm thực Việt Nam ~ Tính các món giò, chả, nem truyền thống và đặc sản vùng miền
P: Chả cá Lã Vọng|cha ca; Chả mực Hạ Long|cha muc; Giò lụa (Chả lụa)|Giò lụa|Chả lụa; Nem chua|nem chua thanh hoa; Nem rán (Chả giò)|Nem rán|Chả giò
T: Chả cốm; Chả rươi; Giò thủ (Giò xào)|Giò thủ|Giò xào; Nem nướng Nha Trang|nem nuong
S: Chả bò Đà Nẵng|cha bo; Chả cua; Chả lá lốt|bo la lot; Chả quế; Chả ram tôm đất|cha ram; Chả trứng (Cơm tấm)|Chả trứng|Cơm tấm; Chả tôm; Giò bò; Nem Lai Vung; Nem lụi Huế|nem lui; Nem nắm Giao Thủy|nem nam; Nem phùng; Nem tai
R: Chả chìa Hạ Lũng|cha chia; Chả cá thu; Chả cá thác lác; Chả giò rế; Chả hoa Năm Thụy|cha hoa; Chả mỡ; Chả ốc; Giò dăm bông; Giò me (Giò bê Nghệ An)|Giò me|Giò bê Nghệ An|gio be; Nem bì; Nem chạo; Nem cua bể; Nem thính
D: Chả ngó sen; Chả phượng; Chả đùm; Giò bì; Nem bùi Bắc Ninh|nem bui
K: Giò ngựa; Nem chua chợ Huyện

// vn_genz_026 (krillion_vn_dives.json)
# Kể tên một nhân vật nổi tiếng trong bộ manga/anime Naruto ~ Tính các nhân vật xuất hiện trong mạch truyện chính Naruto / Naruto Shippuden
P: Hinata Hyuga|hinata; Itachi Uchiha|itachi; Kakashi Hatake|kakashi; Naruto Uzumaki|naruto; Sakura Haruno|sakura; Sasuke Uchiha|sasuke
T: Gaara; Jiraiya; Orochimaru; Tsunade
S: Hashirama Senju|hashirama|de nhat; Hiruzen Sarutobi|hiruzen|de tam; Ino Yamanaka; Kurama (Cửu Vĩ)|Kurama|Cửu Vĩ; Madara Uchiha|madara; Might Guy; Minato Namikaze|minato|de tu; Neji Hyuga|neji; Obito Uchiha (Tobi)|Obito Uchiha|Tobi|obito; Pain (Nagato)|Pain|Nagato; Rock Lee; Shikamaru Nara|shikamaru; Temari; Tenten; Tobirama Senju|tobirama|de nhi
R: Asuma Sarutobi|asuma; Choji Akimichi|choji; Deidara; Haku; Hidan; Kabuto Yakushi|kabuto; Kaguya Otsutsuki|kaguya; Kakuzu; Kiba Inuzuka|kiba; Killer Bee; Kisame Hoshigaki|kisame; Konan; Kurenai Yuhi|kurenai; Kushina Uzumaki|kushina; Sasori; Shino Aburame|shino; Zabuza Momochi|zabuza
D: Anko Mitarashi|anko; Danzo Shimura|danzo; Darui; Hanabi Hyuga|hanabi; Karin; Kimimaro; Mei Terumi; Onoki; Shizune; Yamato
K: Samui; Tayuya; Teuchi (Chủ quán mì Ichiraku)|Teuchi|Chủ quán mì Ichiraku|ong chu quan mi|ichiraku

// vn_geo_023 (krillion_vn_dives.json)
# Kể tên một di tích Quốc gia đặc biệt nổi tiếng tại Việt Nam ~ Tính các di tích lịch sử, kiến trúc nghệ thuật, khảo cổ hoặc danh lam thắng cảnh cấp Quốc gia đặc biệt
P: Dinh Độc Lập; Hồ Hoàn Kiếm và Đền Ngọc Sơn|ho hoan kiem|den ngoc son; Khu di tích Kim Liên (Nghệ An)|Khu di tích Kim Liên|Nghệ An|kim lien; Khu di tích Đền Hùng|den hung; Văn Miếu - Quốc Tử Giám|van mieu
T: Khu di tích Pác Bó|pac bo; Khu di tích Tân Trào|tan trao; Địa đạo Củ Chi|cu chi
S: Chiến trường Điện Biên Phủ|dien bien phu; Chùa Hương (Hương Sơn)|Chùa Hương|Hương Sơn; Cố đô Hoa Lư|hoa lu; Di tích lịch sử Nhà tù Côn Đảo|nha tu con dao; Khu di tích Côn Sơn - Kiếp Bạc|con son kiep bac|son kiep bac; Khu di tích Cổ Loa|co loa; Khu di tích Yên Tử|yen tu; Thành cổ Quảng Trị|quang tri; Đôi bờ Hiền Lương - Bến Hải|hien luong ben hai; Địa đạo Vịnh Mốc
R: Chùa Bút Tháp; Chùa Dâu (Bắc Ninh)|Chùa Dâu|Bắc Ninh; Chùa Keo (Thái Bình)|Chùa Keo|Thái Bình; Chùa Thầy; Chùa Tây Phương; Di tích lịch sử Nhà tù Phú Quốc|nha tu phu quoc; Di tích lịch sử Nhà tù Sơn La|nha tu son la; Khu di tích Bạch Đằng|bach dang; Khu di tích Lam Kinh (Thanh Hóa)|Khu di tích Lam Kinh|Thanh Hóa|lam kinh; Đền Phù Đổng|phu dong; Đền Sóc (Sóc Sơn)|Đền Sóc|Sóc Sơn; Đền Trần - Chùa Phổ Minh|den tran
D: Chùa Vĩnh Nghiêm (Bắc Giang)|Chùa Vĩnh Nghiêm|Bắc Giang; Khu di tích Gò Tháp|go thap; Khu di tích Óc Eo - Ba Thê|oc eo; Đình Thổ Tang|tho tang; Đình Tây Đằng
K: Bãi đá cổ Sa Pa; Di chỉ khảo cổ Hang Xóm Trại|hang xom trai

// vn_food_017 (krillion_vn_dives.json)
# Kể tên một món cơm đặc sản hoặc phổ biến tại Việt Nam ~ Tính các món cơm có tên gọi riêng của ẩm thực Việt Nam
P: Cơm chiên dương châu|com rang dua bo|com chien; Cơm gà Hội An|com ga; Cơm niêu; Cơm tấm (Cơm tấm sườn bì chả)|Cơm tấm|Cơm tấm sườn bì chả|com suon
T: Cơm cháy Ninh Bình|com chay; Cơm hến; Cơm lam
S: Cơm bình dân (Cơm bụi)|Cơm bình dân|Cơm bụi; Cơm bò lúc lắc; Cơm cháy chà bông; Cơm cháy kho quẹt; Cơm gà Hải Nam; Cơm gà Phú Yên; Cơm gà Tam Kỳ; Cơm gà xối mỡ; Cơm rượu; Cơm sườn nướng
R: Cơm chiên cá mặn; Cơm chiên tỏi; Cơm cà ri gà; Cơm gà Nha Trang; Cơm nắm muối vừng|com nam; Cơm nếp; Cơm sen (Cơm hấp lá sen)|Cơm sen|Cơm hấp lá sen|com la sen; Cơm trộn thập cẩm; Cơm âm phủ (Huế)|Cơm âm phủ|Huế; Cơm đập; Cơm độn (Cơm độn khoai / sắn)|Cơm độn|com don khoai
D: Cơm gà xé phay; Cơm hến cồn Hến; Cơm lam ống nứa; Cơm mẻ; Cơm vắt
K: Cơm dừa Bến Tre|com trai dua; Cơm ghẹ Phú Quốc|com ghe

// vn_food_018 (krillion_vn_dives.json)
# Kể tên một món mặn (món kho, chiên, xào, rim) quen thuộc trong mâm cơm gia đình Việt ~ Tính các món ăn mặn ăn kèm cơm trắng hằng ngày ở Việt Nam
P: Cá kho tộ|ca kho; Sườn xào chua ngọt; Thịt kho tàu (Thịt kho trứng)|Thịt kho tàu|Thịt kho trứng; Thịt rang cháy cạnh|thit ba chi rang; Trứng chiên (Trứng rán)|Trứng chiên|Trứng rán
T: Gà rang gừng (Gà kho gừng)|Gà rang gừng|Gà kho gừng; Tôm rim mặn ngọt|tom rang thit|tom rim; Đậu phụ sốt cà chua (Đậu hũ sốt cà)|Đậu phụ sốt cà chua|Đậu hũ sốt cà|dau sot ca chua
S: Bò lúc lắc; Bò xào hành tây / cần tỏi|Bò xào hành tây|cần tỏi|bo xao; Chả lá lốt; Cá chiên sốt cà chua|ca sot ca chua; Cá rán giòn (Cá chiên)|Cá rán giòn|Cá chiên|ca ran; Gà kho sả ớt; Kho quẹt; Lòng xào dưa; Mướp xào lòng gà; Mực xào cần tỏi|muc xao; Rau muống xào tỏi; Thịt kho tiêu; Thịt luộc cà pháo|thit luoc; Thịt nướng / Sườn nướng|Thịt nướng|Sườn nướng; Trứng sốt cà chua; Trứng đúc thịt; Đậu phụ nhồi thịt|dau nhoi thit; Ếch xào sả ớt
R: Ba chỉ kho mắm ruốc|thit kho mam ruoc; Cà tím nhồi thịt / bung|Cà tím nhồi thịt|bung|ca tim om dau; Cá bống kho tiêu; Cá cơm chiên giòn / kho tiêu|Cá cơm chiên giòn|kho tiêu|ca com kho; Cá nục kho cà chua (Kho rục)|Cá nục kho cà chua|Kho rục|ca nuc kho; Cá rô kho tộ; Cá trắm kho riềng; Mắm chưng thịt|mam chung; Sườn ram mặn; Thịt băm rang mắm tép|mam tep chung thit; Thịt kho măng; Vịt kho gừng; Ốc nấu chuối đậu
D: Dưa cải xào tóp mỡ; Khô cá đù chiên; Lươn om chuối đậu; Tép rang khế
K: Mắm ruốc xào sả ớt thịt ba rọi|mam ruoc xao thit; Rươi kho niêu đất

// vn_geo_016 (krillion_vn_dives.json)
# Kể tên một thành phố du lịch hoặc đô thị nổi tiếng ở Việt Nam (KHÔNG tính 6 thành phố trực thuộc Trung ương: Hà Nội, TP.HCM, Hải Phòng, Đà Nẵng, Huế, Cần Thơ) ~ Tính các thành phố/đô thị du lịch, kinh tế nổi tiếng thuộc tỉnh
P: Hạ Long; Hội An; Nha Trang; Vũng Tàu; Đà Lạt
T: Buôn Ma Thuột; Phan Thiết; Quy Nhơn; Sa Pa
S: Biên Hòa; Châu Đốc; Cà Mau; Long Xuyên; Mỹ Tho; Nam Định; Ninh Bình (Hoa Lư)|Ninh Bình|Hoa Lư; Pleiku; Rạch Giá; Thái Nguyên; Thủ Dầu Một; Tuy Hòa; Vinh; Việt Trì; Đồng Hới
R: Bạc Liêu; Bảo Lộc; Bến Tre; Cao Lãnh; Gia Nghĩa; Hà Tiên; Hà Tĩnh; Kon Tum; Móng Cái; Phan Rang - Tháp Chàm|phan rang; Quảng Ngãi; Sa Đéc; Sóc Trăng; Sầm Sơn; Tam Kỳ; Đông Hà
D: Chí Linh; Cẩm Phả; Phúc Yên; Từ Sơn; Uông Bí
K: Hồng Ngự; Sông Công

// vn_cul_015 (krillion_vn_dives.json)
# Kể tên một loại nhạc cụ, đạo cụ hoặc vật phẩm quen thuộc trong múa Lân - Sư - Rồng và Tết Trung thu Việt Nam ~ Tính các đồ chơi, bánh, đạo cụ đặc trưng của đêm hội Trung thu và múa lân Việt Nam
P: Bánh trung thu (Bánh nướng / Bánh dẻo)|Bánh trung thu|banh nuong; Mặt nạ Ông Địa|ong dia; Đèn ông sao; Đầu lân (Đầu múa lân)|Đầu lân|Đầu múa lân
T: Chó bưởi (Bày mâm cỗ Trung thu)|Chó bưởi|Bày mâm cỗ Trung thu; Trống múa lân (Trống hội)|Trống múa lân|Trống hội|trong lan|trong trung thu; Đèn kéo quân
S: Chũm chọe (Xèng / Chập cheng)|Chũm chọe|xeng|chap cheng; Con rồng vải (Múa rồng)|Con rồng vải|Múa rồng|rong vai mua rong|rong vai; Mâm ngũ quả Trung thu|mam co trung thu; Mặt nạ giấy bồi; Quạt giấy của Ông Địa|quat ong dia; Quả bưởi / Quả na / Quả hồng|Quả bưởi|Quả na|Quả hồng|buoi qua na qua hong|buoi|hong; Thanh la (Chiêng nhỏ)|Thanh la|Chiêng nhỏ; Đèn bươm bướm; Đèn con thỏ; Đèn cá chép; Đèn lồng giấy xếp|den long; Đầu sư tử
R: Bánh con lợn / Bánh cá (Bánh dẻo hình thú)|Bánh con lợn / Bánh cá|Bánh dẻo hình thú|Bánh con lợn; Mai hoa thung (Cọc múa lân)|Mai hoa thung|Cọc múa lân; Mặt nạ chú Tễu / Tôn Ngộ Không|Mặt nạ chú Tễu|Tôn Ngộ Không|mat na ton ngo khong; Pháo bông que|phao bong; Tiến sĩ giấy; Trống bỏi; Trống ếch; Tàu thủy sắt tây; Tò he Trung thu|to he; Ông đánh gậy (Đồ chơi dân gian)|Ông đánh gậy|Đồ chơi dân gian; Đèn lon bia / Lon sữa bò tự chế|Đèn lon bia|Lon sữa bò tự chế
D: Cầu lửa / Quả châu múa rồng|Cầu lửa|Quả châu múa rồng|qua chau|chau mua rong; Hạt bưởi xâu dây đốt sáng|hat buoi dot; Đèn cù (Đèn con quay)|Đèn cù|Đèn con quay
K: Đèn con cua / Con tôm giấy bóng kính|Đèn con cua|Con tôm giấy bóng kính|tom giay bong kinh; Đèn quả trám

// vn_food_015 (krillion_vn_dives.json)
# Kể tên một giống gạo hoặc nếp đặc sản nổi tiếng của Việt Nam ~ Tính tên giống lúa/gạo/nếp nổi tiếng được trồng và bán phổ biến tại Việt Nam
P: Gạo ST25|st25; Gạo Tám xoan (Tám Hải Hậu)|Gạo Tám xoan|Tám Hải Hậu|tam xoan|gao tam; Nếp cái hoa vàng
T: Gạo Bắc Hương|bac huong; Gạo Nàng thơm Chợ Đào|nang thom cho dao|nang thom; Gạo ST24|st24
S: Gạo Hương Lài|huong lai; Gạo Jasmine|jasmine; Gạo Nàng Hoa|nang hoa; Gạo Séng Cù|seng cu; Gạo Tài Nguyên|tai nguyen; Gạo lứt huyết rồng|huyet rong|gao lut; Nếp Tú Lệ; Nếp cẩm (Nếp than)|Nếp cẩm|Nếp than; Nếp nương Điện Biên|nep nuong
R: Gạo Bụi Sữa|bui sua; Gạo Dự Hương|du huong; Gạo Một Bụi Đỏ|mot bui do; Gạo OM18|om18; Gạo OM5451|om5451; Gạo Séng Cù Mường Khương; Gạo Đài Thơm 8|dai thom 8; Nếp Nhung; Nếp ngỗng; Nếp sáp Long An|nep sap
D: Gạo C tám / Gạo 504|Gạo C tám|Gạo 504; Gạo Hàm Châu|ham chau; Gạo Khang Dân|khang dan; Gạo Nàng Nhen|nang nhen
K: Gạo Mường Lò; Nếp Khẩu Tan Đón|khau tan don

// vn_genz_025 (krillion_vn_dives.json)
# Kể tên một ca khúc nhạc Việt kinh điển từng thống trị bảng xếp hạng (từ thời ITV, Zing MP3 đến Spotify) ~ Tính các bài hát V-Pop / Ballad / Indie nổi tiếng được đông đảo khán giả Việt thuộc lời
P: Chiếc Khăn Gió Ấm; Em Gái Mưa; Phía Sau Một Cô Gái; Sau Tất Cả; Vầng Trăng Khóc; Vợ Người Ta
T: Dấu Mưa|dau mua trung quan; Giấc Mơ Trưa; Xe Đạp|xe dap thuy chi; Đôi Mắt|doi mat wanbi
S: Anh Ơi Ở Lại; Bay Giữa Ngân Hà; Bên Trên Tầng Lầu; Bạc Phận; Bốn Chữ Lắm; Con Đường Mưa|duong mua; Có Chàng Trai Viết Lên Cây; Giấc Mơ Thần Tiên; Gác Lại Âu Lo; Hoa Nở Không Màu|no khong mau; Hồng Nhan; Lạ Lùng|la lung vu; Ngôi Nhà Hạnh Phúc; Người Hãy Quên Em Đi; Nàng Thơ; Nắm Lấy Tay Anh; Nếu Lúc Đó; Sóng Gió; Thằng Điên; Tìm Lại Bầu Trời; Waiting For You|waiting for you mono; Đi Để Trở Về; Điều Anh Biết; Để Mị Nói Cho Mà Nghe
R: Bánh Mì Không; Bông Hoa Đẹp Nhất; Con Bướm Xuân|buom xuan; Crying Over You; Hẹn Ước Từ Hư Vô; Khó|kho nam cuong; Không Cảm Xúc; Lắng Nghe Nước Mắt; Ngắm Hoa Lệ Rơi; Nếu Như Anh Đến; Please Tell Me Why; Say You Do; Tình Yêu Màu Nắng; Vụt Mất|vut mat wanbi; Yêu Một Người Có Lẽ; Đã Lỡ Yêu Em Nhiều; Đừng Như Thói Quen
D: Có Tất Cả Nhưng Thiếu Anh; Gặp May|gap may wren evans; Hãy Ra Khỏi Người Đó Đi; Nếu Em Còn Tồn Tại; Nếu Là Anh; Sau Lời Từ Khước; Tôi Là Tôi|toi la toi quach thanh danh; Từng Quen|tung quen wren evans; Đổi Thay|doi thay ho quang hieu
K: Hát Cho Em Nghe Mỗi Ngày; Quá Lâu|qua lau vinh khuat; Vết Mưa|vet mua vu cat tuong

// vn_food_013 (krillion_vn_dives.json)
# Kể tên một món lẩu phổ biến ở Việt Nam ~ Tính các món lẩu đặc trưng của Việt Nam hoặc rất phổ biến tại quán lẩu Việt
P: Lẩu Thái|lau thai chua cay; Lẩu hải sản; Lẩu mắm; Lẩu riêu cua bắp bò|lau rieu cua
T: Lẩu bò nhúng dấm|bo nhung dam; Lẩu cá kèo; Lẩu gà lá é
S: Lẩu bò thập cẩm|lau bo; Lẩu cua đồng; Lẩu cá lăng; Lẩu cá tầm; Lẩu dê; Lẩu gà lá giang; Lẩu gà thuốc bắc (Gà tiềm ớt hiểm)|Lẩu gà thuốc bắc|Gà tiềm ớt hiểm|lau ga ot hiem; Lẩu nấm; Lẩu vịt om sấu|vit om sau; Lẩu đuôi bò; Lẩu ếch (Lẩu ếch măng cay)|Lẩu ếch|Lẩu ếch măng cay
R: Lẩu bạch tuộc; Lẩu cháo (Cháo chim / Lòng)|Lẩu cháo|chao chim|long; Lẩu cá linh bông điên điển|lau ca linh; Lẩu cá thác lác khổ qua|lau ca thac lac; Lẩu cá đuối|lau ca duoi vung tau; Lẩu cù lao; Lẩu gà đen (Gà H'Mông)|Lẩu gà đen|Gà H'Mông; Lẩu lòng bò; Lẩu thả Phan Thiết|lau tha; Lẩu ốc
D: Lẩu bần (Lẩu bần Phù Sa)|Lẩu bần|Lẩu bần Phù Sa; Lẩu cháo cá miền Tây; Lẩu cá ngần; Lẩu lươn; Lẩu mắm Châu Đốc
K: Lẩu cá khoai; Lẩu trâu nhúng mẻ|trau nhung me

// vn_life_019 (krillion_vn_dives.json)
# Kể tên một trò chơi bài, cờ hoặc trò giải trí tụ tập phổ biến dịp Tết ở Việt Nam ~ Tính các trò chơi nhóm phổ biến trong gia đình, bạn bè tại Việt Nam
P: Bài cào (Ba cây)|Bài cào|Ba cây; Bầu cua tôm cá|bau cua; Lô tô (Kêu lô tô)|Lô tô|Kêu lô tô; Tiến lên miền Nam|tien len; Xì dách (Xì lát)|Xì dách|Xì lát
T: Cờ cá ngựa; Mậu binh (Binh xập xám)|Mậu binh|Binh xập xám|xap xam; Phỏm (Tá lả)|Phỏm|Tá lả; Sâm lốc
S: Bida (Bi-a)|Bida|Bi-a; Chắn (Đánh chắn)|Chắn|Đánh chắn; Cờ caro|caro; Cờ tướng; Cờ tỷ phú; Cờ vua; Hát karaoke|karaoke; Liêng; Ma sói; Mèo nổ (Exploding Kittens)|Mèo nổ|Exploding Kittens; Rút gỗ (Jenga)|Rút gỗ|Jenga; Uno; Xì tố
R: Bài chòi; Cờ thú; Cờ vây; Cờ úp; Tam cúc; Tiến lên miền Bắc; Tổ tôm; Tứ sắc; Xí ngầu (Tài xỉu vui)|Xí ngầu|Tài xỉu vui; Đô mi nô (Domino)|Đô mi nô
D: Bắn cá / Phi tiêu|Bắn cá|Phi tiêu; Cờ gánh; Cờ toán Việt Nam; Cờ tư lệnh
K: Bài cẩu (Bài bất)|Bài cẩu|Bài bất; Đổ xăm hường (Huế)|Đổ xăm hường|Huế|xam huong

// vn_life_016 (krillion_vn_dives.json)
# Kể tên một loại nhạc chuông, âm thanh hoặc tiếng rao quen thuộc trên đường phố Việt Nam ~ Tính những âm thanh đặc trưng hằng ngày ở khu dân cư, đường phố Việt Nam
P: Tiếng còi xe máy / xe tải|Tiếng còi xe máy|xe tải|coi xe|coi xe may xe tai|coi xe may; Tiếng loa phường|loa phuong; Tiếng rao bánh mì nóng|banh mi sai gon|banh mi nong|rao banh mi nong; Tiếng rao ve chai / đồng nát|Tiếng rao ve chai|đồng nát|ve chai|ai sat vun|ve chai dong nat|rao ve chai dong nat|rao ve chai
T: Tiếng gõ hủ tiếu gõ|hu tieu go|go hu tieu go; Tiếng rao bánh giò / bánh bao nóng|Tiếng rao bánh giò|bánh bao nóng|banh gio banh bao nong|rao banh gio banh bao nong|rao banh gio; Tiếng rao tẩm quất / cắt tóc / mài dao kéo|Tiếng rao tẩm quất|cắt tóc|mài dao kéo|tam quat cat toc mai dao keo|rao tam quat cat toc mai dao keo|tam quat|rao tam quat
S: Tiếng chuông xe rác|xe rac|nhac xe rac|chuong xe rac; Tiếng gà gáy sáng|ga gay|ga gay sang; Tiếng karaoke loa kéo|loa keo|karaoke|karaoke loa keo; Tiếng rao bán vé số|ve so|ban ve so|rao ban ve so; Tiếng rao bán xôi / bánh khúc|Tiếng rao bán xôi|bánh khúc|xoi lac banh khuc|ban xoi banh khuc|rao ban xoi banh khuc|ban xoi|rao ban xoi; Tiếng rao bắp luộc / khoai lang nướng|Tiếng rao bắp luộc|khoai lang nướng|bap luoc|khoai nuong|bap luoc khoai lang nuong|rao bap luoc khoai lang nuong|rao bap luoc; Tiếng rao kem (Kèn bóp kem)|Tiếng rao kem|Kèn bóp kem|ken ban kem|kem ong|kem ken bop kem|rao kem ken bop kem|rao kem; Tiếng rao sữa đậu nành / tàu hũ|Tiếng rao sữa đậu nành|tàu hũ|tau hu nong|tao pho|sua dau nanh tau hu|rao sua dau nanh tau hu|sua dau nanh|rao sua dau nanh; Tiếng rao trứng vịt lộn|trung vit lon|hot vit lon|rao trung vit lon; Tiếng ve sầu mùa hè|tieng ve|ve sau mua he
R: Tiếng chuông chùa / chuông nhà thờ|Tiếng chuông chùa|chuông nhà thờ|chuong chua|chuong chua chuong nha tho; Tiếng còi tàu hỏa|coi tau hoa; Tiếng pháo hoa giao thừa|phao hoa|phao hoa giao thua; Tiếng rao bán chiếu / nệm|Tiếng rao bán chiếu|nệm|ban chieu|ban chieu nem|rao ban chieu nem|rao ban chieu; Tiếng rao bán chổi lông gà / đồ nhựa|Tiếng rao bán chổi lông gà|đồ nhựa|ban choi|ban choi long ga do nhua|rao ban choi long ga do nhua|ban choi long ga|rao ban choi long ga; Tiếng rao bán cốm|ban com|rao ban com; Tiếng rao bán trái cây (Bưởi, dừa, xoài...)|Tiếng rao bán trái cây|xe trai cay|buoi dua xoai|ban trai cay buoi dua xoai|rao ban trai cay buoi dua xoai|ban trai cay|rao ban trai cay; Tiếng rao báo sáng|ban bao|bao sang|rao bao sang; Tiếng rao sửa khóa / vá xe|Tiếng rao sửa khóa|vá xe|sua khoa|sua khoa va xe|rao sua khoa va xe|rao sua khoa; Tiếng rao đổi dép / hàn nồi|Tiếng rao đổi dép|hàn nồi|doi dep han noi|rao doi dep han noi|doi dep|rao doi dep; Tiếng trống múa lân|trong lan|trong mua lan
D: Tiếng lách cách kéo cắt thịt bò khô (gỏi khô bò)|Tiếng lách cách kéo cắt thịt bò khô|gỏi khô bò|keo cat bo kho|lach cach keo cat thit bo kho goi kho bo|lach cach keo cat thit bo kho; Tiếng rao bán cây cảnh|ban cay canh|rao ban cay canh; Tiếng rao bánh cam bánh còng|banh cam banh cong|rao banh cam banh cong; Tiếng rao bánh tẻ / bánh rán|Tiếng rao bánh tẻ|bánh rán|banh te banh ran|rao banh te banh ran|rao banh te
K: Tiếng rao thu mua tóc rối|toc roi|thu mua toc roi|rao thu mua toc roi; Tiếng rao ép plastic / ép dẻo|Tiếng rao ép plastic|ép dẻo|ep plastic|ep plastic ep deo|rao ep plastic ep deo|rao ep plastic

// vn_food_014 (krillion_vn_dives.json)
# Kể tên một loại ốc hoặc nghêu/sò hay có trong thực đơn quán ốc vỉa hè Việt Nam ~ Tính các loài nhuyễn thể vỏ cứng phổ biến tại các quán ốc Việt Nam
P: Nghêu (Ngao)|Nghêu|Ngao; Sò huyết; Ốc bươu (Ốc nhồi)|Ốc bươu|Ốc nhồi; Ốc hương; Ốc len (Ốc len xào dừa)|Ốc len|Ốc len xào dừa; Ốc móng tay
T: Sò điệp; Ốc cà na; Ốc mỡ
S: Hàu (Hào nướng mỡ hành)|Hàu|Hào nướng mỡ hành; Sò dương; Sò lông; Ốc bông; Ốc giác; Ốc mít; Ốc nhảy; Ốc tỏi; Ốc vặn (Ốc ruốc)|Ốc vặn|Ốc ruốc; Ốc đá
R: Chem chép; Sò mai (Cồi biên mai)|Sò mai|Cồi biên mai|bien mai; Tu hài (Ốc vòi voi)|Tu hài|Ốc vòi voi; Vẹm xanh; Ốc bàn tay; Ốc gai; Ốc gạo; Ốc hoàng hậu; Ốc hút (Ốc gạo miền Trung)|Ốc hút|Ốc gạo miền Trung; Ốc khế; Ốc sư tử; Ốc vú nàng; Ốc đắng; Ốc đỏ
D: Bàn mai; Sò vẹo; Ốc cối; Ốc mặt trăng; Ốc ngựa; Ốc đĩa
K: Ốc nhảy đỏ; Ốc nón

// vn_life_011 (krillion_vn_dives.json)
# Kể tên một loại lá cây thường dùng để gói bánh hoặc nấu ăn trong đời sống người Việt ~ Tính các loại lá dùng bọc, gói thực phẩm hoặc tạo màu/mùi khi nấu món Việt
P: Lá chuối; Lá dong; Lá dứa (Lá nếp)|Lá dứa|Lá nếp; Lá sen
T: Lá chanh; Lá cẩm; Lá lốt
S: Lá gai; Lá giang; Lá mơ lông|la mo; Lá sung; Lá tre; Lá đinh lăng|dinh lang; Lá ổi
R: Lá bàng; Lá bưởi; Lá chùm ruột; Lá cách; Lá gừng; Lá mít; Lá mắc mật (Móc mật)|Lá mắc mật|Móc mật; Lá nghệ; Lá vông; Lá é
D: Lá bồ công anh; Lá chít; Lá cọ; Lá dứa dại; Lá kè; Lá lồm; Lá nếp cẩm; Lá tàu bay; Lá đoác
K: Lá khúc (Rau khúc)|Lá khúc|Rau khúc; Lá sau sau

// vn_his_014 (krillion_vn_dives.json)
# Kể tên một hiệp định, hội nghị, tuyên ngôn hoặc văn kiện lịch sử quan trọng của Việt Nam ~ Tính các văn kiện, chiếu chỉ, hiệp định nổi tiếng từ thời phong kiến đến thế kỷ XX
P: Bình Ngô đại cáo; Chiếu dời đô (Thiên đô chiếu)|Chiếu dời đô|Thiên đô chiếu; Hiệp định Genève (1954)|Hiệp định Genève|1954|hiep dinh gionevo|hiep dinh geneva; Hiệp định Paris (1973)|Hiệp định Paris|1973; Tuyên ngôn Độc lập (2/9/1945)|Tuyên ngôn Độc lập
T: Hiệp định Sơ bộ (6/3/1946)|Hiệp định Sơ bộ; Hịch tướng sĩ; Lời kêu gọi Toàn quốc kháng chiến (1946)|Lời kêu gọi Toàn quốc kháng chiến|1946|toan quoc khang chien
S: Chiếu Cần Vương; Hiến pháp năm 1946|hien phap 1946; Hoàng Việt luật lệ (Luật Gia Long)|Hoàng Việt luật lệ|Luật Gia Long; Hòa ước Nhâm Tuất (1862)|Hòa ước Nhâm Tuất|1862|nham tuat 1862; Hội nghị Bình Than|binh than; Hội nghị Diên Hồng; Hội nghị Tân Trào|tan trao; Hội nghị thành lập Đảng (1930)|Hội nghị thành lập Đảng|1930|thanh lap dang; Quốc triều hình luật (Luật Hồng Đức)|Quốc triều hình luật|Luật Hồng Đức; Tạm ước 14/9/1946|tam uoc|tam uoc 14
R: Hòa ước Giáp Tuất (1874)|Hòa ước Giáp Tuất|1874|giap tuat 1874; Hòa ước Harmand (Quý Mùi 1883)|Hòa ước Harmand|Quý Mùi 1883|uoc harmand; Hòa ước Patenôtre (Giáp Thân 1884)|Hòa ước Patenôtre|Giáp Thân 1884|patenotre; Đề cương về văn hóa Việt Nam (1943)|Đề cương về văn hóa Việt Nam|1943|de cuong van hoa
D: Chiếu lập học (Quang Trung)|Chiếu lập học|Quang Trung; Hình thư (thời Lý)|Hình thư|thời Lý; Hội thề Lũng Nhai; Hội thề Đông Quan
K: Bản yêu sách của nhân dân An Nam (1919)|Bản yêu sách của nhân dân An Nam|1919|yeu sach 8 diem; Quân trung từ mệnh tập

// vn_food_012 (krillion_vn_dives.json)
# Kể tên một món canh quen thuộc trong mâm cơm gia đình Việt Nam ~ Tính các món canh nấu hằng ngày ở gia đình ba miền Bắc – Trung – Nam
P: Canh bí đỏ (Bí rợ)|Canh bí đỏ|Bí rợ; Canh chua cá lóc (Canh chua)|Canh chua cá lóc|Canh chua; Canh cua rau đay (Canh cua mồng tơi)|Canh cua rau đay|Canh cua mồng tơi|canh cua; Canh cải nấu thịt / gừng|Canh cải nấu thịt|gừng|canh cai; Canh rau ngót thịt băm|canh rau ngot
T: Canh khoai mỡ; Canh khổ qua nhồi thịt|canh kho qua; Canh sấu nấu sườn (Canh chua sấu)|Canh sấu nấu sườn|Canh chua sấu|canh sau
S: Canh bí đao (Bí xanh)|Canh bí đao|Bí xanh; Canh bầu nấu tôm|canh bau; Canh cà chua trứng (Canh mây)|Canh cà chua trứng|Canh mây|canh trung ca chua; Canh dưa chua thịt bò (Canh dưa cải)|Canh dưa chua thịt bò|Canh dưa cải|canh dua bo|canh dua chua; Canh hến nấu bầu / rau cải|Canh hến nấu bầu|rau cải|canh hen; Canh khoai tây cà rốt nấu xương|canh xuong ham; Canh măng chua|canh mang; Canh mướp hương|canh muop; Canh mồng tơi nấu tôm|canh mong toi; Canh ngao nấu chua (Canh nghêu)|Canh ngao nấu chua|Canh nghêu|canh ngao; Canh rau muống luộc dầm sấu / chanh|Canh rau muống luộc dầm sấu|chanh|nuoc rau muong; Canh rong biển
R: Canh cá rô rau cải; Canh củ sen hầm xương|canh cu sen; Canh dọc mùng; Canh hoa thiên lý|canh thien ly; Canh hẹ đậu hũ non|canh he; Canh khoai sọ nấu xương|canh khoai so; Canh kim chi; Canh lá giang; Canh rau dền; Canh rau má thịt băm|canh rau ma; Canh rau đay mướp; Canh tần ô (Cải cúc)|Canh tần ô|Cải cúc|canh cai cuc
D: Canh chua bông điên điển|canh chua dien dien; Canh chuối đậu|oc nau chuoi dau; Canh mít non; Canh rau tập tàng|rau tap tang; Canh rạm
K: Canh kiểm (Chè kiểm miền Tây)|Canh kiểm|Chè kiểm miền Tây; Canh rau sắng

// vn_genz_022 (krillion_vn_dives.json)
# Kể tên một tựa game Mobile, Webgame, Flash hoặc Java huyền thoại của giới trẻ Việt Nam ~ Tính các game trên điện thoại (Java, iOS, Android), Zing Me, Facebook, Gamevui hoặc game mini văn phòng
P: Angry Birds; Liên Quân Mobile|lien quan|lqmb; Plants vs. Zombies|hoa qua noi gian|qua noi gian; Subway Surfers|subway surfer; Temple Run; Đào Vàng (Gold Miner)|Đào Vàng|Gold Miner
T: Bắn Trứng Khủng Long (Dynomite)|Bắn Trứng Khủng Long|Dynomite; Free Fire|lua chua; Fruit Ninja|chem hoa qua; Pikachu|pikachu co dien
S: Avatar (Teamobi)|Avatar|Teamobi; Bắn Gà (Chicken Invaders)|Bắn Gà|Chicken Invaders; Candy Crush Saga|candy crush; Clash of Clans; Cut the Rope; Cá Lớn Nuốt Cá Bé (Feeding Frenzy)|Cá Lớn Nuốt Cá Bé|Feeding Frenzy; Dragon City; Flappy Bird; Khu Vườn Trên Mây|kvtm; Kim Cương (Bejeweled)|Kim Cương|Bejeweled; Mobi Army|army; My Talking Tom|talking tom|meo tom; Ngọc Rồng Online|ngoc rong; Ninja School|ninja school online; Shadow Fight|shadow fight 2
R: Agar.io; Asphalt (Asphalt 6 / 8)|Asphalt|asphalt 8|asphalt 6; Boom It|bomb it; Chiến Dịch Huyền Thoại; Chú Khỉ Buồn; Five Nights at Freddy's|fnaf; Nông Trại Vui Vẻ; Slither.io|ran san moi; Tập Kích; Where's My Water?|ca sau tam; iGà; Đại Ca Ra Tù (Hobo)|Đại Ca Ra Tù|Hobo; Đảo Rồng
D: Assassin's Creed Brotherhood (Java)|Assassin's Creed Brotherhood|Java|assassins creed java; Hoàng Tử Ba Tư (Prince of Persia Java)|Hoàng Tử Ba Tư|Prince of Persia Java|prince of persia; Hugo (chơi qua điện thoại bàn trên TV)|Hugo|chơi qua điện thoại bàn trên TV|vui cung hugo; Monster Legends; PokeWar

// vn_cul_011 (krillion_vn_dives.json)
# Kể tên một loại mứt, hạt hoặc kẹo thường có trong khay bánh mứt Tết của người Việt ~ Tính các loại mứt, hạt rang, kẹo truyền thống đặt trong khay tiếp khách ngày Tết
P: Hạt bí; Hạt dưa; Hạt hướng dương; Mứt dừa; Mứt gừng
T: Hạt dẻ cười; Mứt bí đao (Mứt bí)|Mứt bí đao|Mứt bí; Mứt hạt sen|mut sen
S: Bánh quy bơ (Danisa)|Bánh quy bơ|Danisa; Hạnh nhân; Hạt mắc ca|mac ca; Hạt điều rang muối|hat dieu; Kẹo dừa; Kẹo lạc (Kẹo đậu phộng)|Kẹo lạc|Kẹo đậu phộng; Kẹo mè xửng|me xung; Mứt chùm ruột; Mứt cà rốt; Mứt dâu tây; Mứt khoai lang; Mứt khế; Mứt me; Mứt mãng cầu; Mứt quất (Mứt tắc)|Mứt quất|Mứt tắc; Nho khô; Ô mai (Xí muội)|Ô mai|Xí muội
R: Kẹo dồi; Mứt cà chua bi; Mứt củ năng; Mứt hồng (Hồng sấy dẻo)|Mứt hồng|Hồng sấy dẻo; Mứt táo ta; Mứt vỏ bưởi; Mứt vỏ cam; Mứt đậu trắng; Sô cô la đồng tiền
D: Mứt atiso đỏ (Hoa bụp giấm)|Mứt atiso đỏ|Hoa bụp giấm|mut atiso|bup giam; Mứt củ sen; Mứt lạc (Trứng chim)|Mứt lạc|Trứng chim|mut trung chim; Mứt đu đủ
K: Mứt chà là; Mứt hạt bàng Côn Đảo|mut hat bang

// vn_life_012 (krillion_vn_dives.json)
# Kể tên một câu chúc Tết truyền thống phổ biến của người Việt ~ Tính các câu chúc ngắn 4 chữ hoặc câu chúc quen thuộc dịp đầu năm mới
P: An khang thịnh vượng; Chúc mừng năm mới; Sức khỏe dồi dào; Tiền vô như nước|tien vao nhu nuoc; Vạn sự như ý
T: Mã đáo thành công; Phát tài phát lộc; Tấn tài tấn lộc
S: Cung chúc tân xuân; Công thành danh toại; Gia đình hạnh phúc; Hay ăn chóng lớn; Học giỏi chăm ngoan; Mua may bán đắt; Năm mới bình an; Phúc như Đông Hải; Sống lâu trăm tuổi; Thuận buồm xuôi gió; Thọ tỷ Nam Sơn; Tài lộc đầy nhà
R: Cát tường như ý; Khai xuân đại cát; Ngũ phúc lâm môn; Sớm có người yêu / Sớm lấy chồng|Sớm có người yêu|Sớm lấy chồng; Thăng quan tiến chức; Triệu điều bất ngờ; Tỷ sự như mơ; Đắc tài đắc lộc
D: Bách niên giai lão; Hòa khí sinh tài; Phúc lộc song toàn; Xuân đáo bình an
K: Tống cựu nghênh tân; Tứ thời bát tiết bình an

// vn_life_010 (krillion_vn_dives.json)
# Kể tên một loại đồ vật thường được đặt trên bàn thờ gia tiên của người Việt ~ Tính vật phẩm thờ cúng và lễ vật truyền thống trên bàn thờ
P: Bát hương (Lư hương)|Bát hương|Lư hương; Di ảnh (Ảnh thờ)|Di ảnh|Ảnh thờ; Mâm ngũ quả|dia trai cay|mam bong; Nhang (Hương)|Nhang|Hương; Đèn thờ (Nến / Chân nến)|Đèn thờ|chan nen
T: Bộ đỉnh đồng (Đỉnh hương)|Bộ đỉnh đồng|Đỉnh hương|dinh dong|lu dong; Kỷ chén thờ (Chén nước)|Kỷ chén thờ|Chén nước|ky chen; Lọ hoa (Bình hoa)|Lọ hoa|Bình hoa
S: Bánh chưng / Bánh tét|Bánh chưng|Bánh tét; Hoành phi câu đối|hoanh phi; Hạc thờ (Đôi hạc)|Hạc thờ|Đôi hạc|hac dong; Khám thờ; Mâm cơm cúng; Ngai thờ / Bài vị|Ngai thờ; Nậm rượu; Trầu cau; Vàng mã (Giấy tiền)|Vàng mã|Giấy tiền; Ống đựng hương|ong huong
R: Bật lửa / Bao diêm|Bật lửa|Bao diêm|diem; Chóe thờ (Đựng gạo, muối, nước)|Chóe thờ|dung gao muoi nuoc; Cửu huyền thất tổ (Liễn thờ)|Cửu huyền thất tổ|Liễn thờ; Gạo và muối|dia gao muoi; Lục bình (Lộc bình)|Lục bình|Lộc bình; Đài thờ; Đèn dầu thờ|den dau; Ấm chén trà nhỏ|bo tra tho
D: Bình vôi; Bộ tam sự / Ngũ sự|Bộ tam sự|Ngũ sự|tam su; Cuốn thư; Cửa võng; Mũ ông Công / Hài giấy|Mũ ông Công|Hài giấy; Tháp bánh / Oản|Tháp bánh|Oản|oan tho|banh
K: Tranh trúc chỉ|truc chi; Đèn thái cực

// vn_his_012 (krillion_vn_dives.json)
# Kể tên một thành cổ hoặc công trình phòng thủ lịch sử tại Việt Nam ~ Tính các tòa thành cổ từ thời Âu Lạc đến nhà Nguyễn
P: Hoàng thành Thăng Long|thang long; Kinh thành Huế; Thành Cổ Loa; Thành cổ Quảng Trị|quang tri; Thành nhà Hồ|tay do
T: Thành Gia Định (Thành Bát Quái)|Thành Gia Định|Thành Bát Quái; Thành cổ Sơn Tây|son tay; Thành Đồ Bàn (Hoàng Đế)|Thành Đồ Bàn|Hoàng Đế
S: Thành Diên Khánh; Thành Hoa Lư; Thành cổ Bắc Ninh|bac ninh; Thành cổ Hà Nội (Cửa Bắc)|Thành cổ Hà Nội|Cửa Bắc|ha noi cua bac|ha noi; Thành cổ Vinh|thanh vinh; Thành cổ Đồng Hới|thanh dong hoi; Thành nhà Mạc (Lạng Sơn / Tuyên Quang)|Thành nhà Mạc|lang son|tuyen quang
R: Lũy Thầy (Đào Duy Từ)|Lũy Thầy|Đào Duy Từ; Thành cổ Biên Hòa|bien hoa; Thành cổ Bình Định|binh dinh; Thành cổ Hưng Yên|hung yen; Thành cổ Hải Dương|hai duong; Thành cổ Luy Lâu|luy lau; Thành cổ Nam Định|nam dinh; Thành cổ Thanh Hóa (Hạc Thành)|Thành cổ Thanh Hóa|Hạc Thành|thanh hoa hac thanh; Thành cổ Trà Kiệu|tra kieu; Thành cổ Xương Giang|xuong giang; Thành cổ Điện Hải (Đà Nẵng)|Thành cổ Điện Hải|Đà Nẵng|dien hai|dien hai da nang
D: Pháo đài Láng; Pháo đài Thần Công (Cát Bà)|Pháo đài Thần Công|Cát Bà; Thành cổ Bản Phủ (Điện Biên)|Thành cổ Bản Phủ|Điện Biên|ban phu|ban phu dien bien; Thành cổ Châu Sa|chau sa; Thành cổ Phú Yên (An Thổ)|Thành cổ Phú Yên|An Thổ|phu yen an tho|phu yen
K: Thành cổ Vạn An|van an

// vn_lang_010 (krillion_vn_dives.json)
# Kể tên một tên đệm hoặc tên gọi Hán-Việt cực kỳ phổ biến của người Việt Nam ~ Tính các tên riêng 1 chữ (như Minh, Anh, Hương, Nam...) phổ biến trong tên người Việt
P: Anh; Huy; Hương; Linh; Minh; Nam; Trang
T: Khang; Khánh; Quân; Vy
S: An; Bình; Cường; Dũng; Hiếu; Hoàng; Huyền; Hà; Hùng; Hải; Lan; Long; Mai; Ngân; Ngọc; Nhi; Phong; Phúc; Phương; Quỳnh; Sơn; Thành; Thư; Thảo; Thắng; Trinh; Trung; Tuấn; Tâm; Tùng; Việt; Vân; Yến; Đạt; Đức
R: Bách; Chi; Châu; Diễm; Diệp; Hân; Khôi; Kiên; Kiệt; Lộc; Nghĩa; Nhung; Oanh; Thịnh; Trâm; Tài; Đan
D: Khuê; Kỳ; Lam; Triết
K: Mẫn; Nghi

// vn_food_011 (krillion_vn_dives.json)
# Kể tên một đặc sản địa phương hay được mua làm quà khi đi du lịch ở Việt Nam ~ Tính các món ăn, đồ khô, bánh kẹo gắn liền với tên một địa phương Việt Nam
P: Bánh đậu xanh Hải Dương|banh dau xanh; Chả mực Hạ Long|cha muc; Cốm làng Vòng|com ha noi; Kẹo dừa Bến Tre|keo dua; Mè xửng Huế|me xung
T: Bánh pía Sóc Trăng; Kẹo cu đơ Hà Tĩnh|keo cu do|cu do; Nem chua Thanh Hóa|nem chua; Thịt trâu gác bếp|trau gac bep
S: Bánh tráng phơi sương Trảng Bàng|banh trang phoi suong; Chè Thái Nguyên; Chả bò Đà Nẵng|cha bo; Cơm cháy Ninh Bình|com chay; Hạt điều rang muối Bình Phước|hat dieu; Muối tôm Tây Ninh|muoi tom; Mứt dâu Đà Lạt|dau tay say; Nước mắm Phú Quốc|nuoc mam; Ô mai Hàng Đường|o mai
R: Bánh cáy Thái Bình; Bánh dừa nướng Quảng Nam|banh dua nuong; Bánh hồng Tam Quan|banh hong; Chả rươi Tứ Kỳ|cha ruoi; Cá kho làng Vũ Đại|ca kho vu dai; Hạt sen Huế; Mực một nắng Phan Thiết|muc mot nang; Nem Lai Vung; Rượu Bàu Đá; Tôm khô Cà Mau|tom kho; Yến sào Khánh Hòa|yen sao
D: Bánh phồng tôm Sa Giang; Khô cá lóc An Giang|kho ca loc; Mật ong hoa bạc hà Hà Giang|mat ong bac ha; Mắm cáy Hải Phòng
K: Bánh tét Trà Cuôn; Sá sùng Quan Lạn|sa sung

// vn_geo_011 (krillion_vn_dives.json)
# Kể tên một vịnh hoặc bãi biển nổi tiếng tại Việt Nam ~ Không tính tên tỉnh/thành đơn thuần trừ khi gắn với tên bãi biển hoặc vịnh
P: Biển Mỹ Khê|my khe; Biển Nha Trang|vinh nha trang; Biển Sầm Sơn|sam son; Vịnh Hạ Long
T: Biển Mũi Né|mui ne; Vịnh Lan Hạ; Vịnh Vĩnh Hy
S: Biển Cửa Lò|cua lo; Biển Hồ Tràm|ho tram; Biển Kỳ Co|ky co; Biển Đồ Sơn|do son; Bãi Sao (Phú Quốc)|Bãi Sao|Phú Quốc; Vịnh Cam Ranh; Vịnh Lăng Cô
R: Biển An Bàng|an bang; Biển Dốc Lết|doc let; Biển Nhật Lệ|nhat le; Biển Ninh Chữ|ninh chu; Biển Thiên Cầm|thien cam; Vịnh Bái Tử Long; Vịnh Vân Phong; Vịnh Xuân Đài
D: Biển Cổ Thạch|co thach; Biển Hải Tiến|hai tien; Biển Lagi|la gi|cam binh; Biển Quất Lâm|quat lam; Bãi Môn; Vịnh Vũng Rô
K: Biển Sa Huỳnh|sa huynh; Biển Vĩnh Thực|vinh thuc

// vn_life_015 (krillion_vn_dives.json)
# Kể tên một ngày lễ, ngày kỷ niệm lớn hoặc ngày Tết trong năm tại Việt Nam ~ Tính cả ngày nghỉ lễ chính thức, Tết cổ truyền âm lịch và các ngày kỷ niệm xã hội phổ biến
P: Giỗ Tổ Hùng Vương (10/3 âm lịch)|Giỗ Tổ Hùng Vương|3 am lich; Ngày Giải phóng miền Nam 30/4|ngay giai phong mien nam 30; Ngày Quốc khánh 2/9|quoc khanh|ngay quoc khanh 2; Ngày Quốc tế Lao động 1/5|ngay quoc te lao dong 1; Tết Nguyên Đán|tet am lich; Tết Trung thu|ram thang 8
T: Lễ Vu Lan (Rằm tháng 7)|Lễ Vu Lan|Rằm tháng 7; Ngày Nhà giáo Việt Nam 20/11|ngay nha giao viet nam 20; Ngày Phụ nữ Việt Nam 20/10|ngay phu nu viet nam 20; Tết Đoan Ngọ (5/5 âm lịch)|Tết Đoan Ngọ|diet sau bo|5 am lich
S: Lễ Phật Đản (Rằm tháng 4)|Lễ Phật Đản|Rằm tháng 4; Ngày Quốc tế Phụ nữ 8/3|ngay quoc te phu nu 8; Ngày Quốc tế Thiếu nhi 1/6|ngay quoc te thieu nhi 1; Ngày Thành lập Quân đội Nhân dân Việt Nam 22/12|ngay thanh lap quan doi nhan dan viet nam 22; Ngày Thành lập Đảng 3/2|ngay thanh lap dang 3; Ngày Thương binh - Liệt sĩ 27/7|ngay thuong binh liet si 27; Ngày Thầy thuốc Việt Nam 27/2|ngay thay thuoc viet nam 27; Ngày Vía Thần Tài (Mùng 10 tháng Giêng)|Ngày Vía Thần Tài|Mùng 10 tháng Giêng|via than tai; Tết Dương lịch (1/1)|Tết Dương lịch|tet tay; Tết Nguyên Tiêu (Rằm tháng Giêng)|Tết Nguyên Tiêu|Rằm tháng Giêng; Tết Thanh Minh|thanh minh; Tết Ông Công Ông Táo (23 tháng Chạp)|Tết Ông Công Ông Táo|23 tháng Chạp|ong cong ong tao
R: Ngày Báo chí Cách mạng Việt Nam 21/6|ngay bao chi cach mang viet nam 21; Ngày Cách mạng Tháng Tám 19/8|ngay cach mang thang tam 19; Ngày Doanh nhân Việt Nam 13/10|ngay doanh nhan viet nam 13; Ngày Gia đình Việt Nam 28/6|ngay gia dinh viet nam 28; Ngày Giải phóng Thủ đô 10/10|ngay giai phong thu do 10; Ngày Thành lập Đoàn TNCS Hồ Chí Minh 26/3|ngay thanh lap doan tncs ho chi minh 26; Tết Trùng Thất (7/7 âm lịch / Thất Tịch)|Tết Trùng Thất|that tich|trung that|7 am lich
D: Ngày Di sản Văn hóa Việt Nam 23/11|ngay di san van hoa viet nam 23; Ngày Pháp luật Việt Nam 9/11|ngay phap luat viet nam 9; Ngày Sách và Văn hóa đọc Việt Nam 21/4|ngay sach va van hoa doc viet nam 21; Tết Cơm mới (Tết Hạ Nguyên / 10/10 âm lịch)|Tết Cơm mới|ha nguyen|tet ha nguyen|10 am lich; Tết Trùng Cửu (9/9 âm lịch)|Tết Trùng Cửu|trung cuu|9 am lich
K: Ngày Truyền thống Luật sư Việt Nam 10/10|ngay truyen thong luat su viet nam 10; Tết Đông Chí|dong chi

// vn_life_009 (krillion_vn_dives.json)
# Kể tên một loại hoa hoặc cây cảnh thường được trưng bày vào dịp Tết ở Việt Nam ~ Tính hoa tươi, chậu cảnh, cành hoa phổ biến trong nhà người Việt ngày Tết
P: Cây quất (Cây tắc)|Cây quất|Cây tắc|quat cay tac|quat; Hoa cúc|cuc mam xoi|cuc vang; Hoa mai|mai vang; Hoa đào|dao nhat tan|dao phai
T: Hoa lan (Lan hồ điệp)|Hoa lan|Lan hồ điệp|lan lan ho diep; Hoa vạn thọ|van tho; Nụ tầm xuân|tam xuan
S: Cây kim tiền|kim tien; Cây phát tài (Phát lộc)|Cây phát tài|Phát lộc|cay phat loc|phat tai phat loc|phat tai; Hoa hướng dương|huong duong; Hoa hồng|hong; Hoa lay ơn (Hoa dơn)|Hoa lay ơn|Hoa dơn|lay on|lay on hoa don; Hoa ly (Hoa bách hợp)|Hoa ly|Hoa bách hợp|ly hoa bach hop|bach hop; Hoa thược dược|thuoc duoc; Hoa trạng nguyên|trang nguyen; Hoa tuyết mai|tuyet mai; Hoa đồng tiền|dong tien
R: Cây bưởi cảnh (Bưởi Diễn)|Cây bưởi cảnh|Bưởi Diễn|buoi canh|buoi canh buoi dien; Cây phật thủ|phat thu; Cây sung cảnh|cay sung|sung canh; Hoa cát tường|cat tuong; Hoa giấy|giay; Hoa hải đường|hai duong; Hoa mào gà|mao ga; Hoa mận / Hoa lê rừng|Hoa mận|Hoa lê rừng|hoa le|man hoa le rung|le rung; Hoa thủy tiên|thuy tien; Hoa đỗ quyên|do quyen
D: Cây trúc mây / Trúc quân tử|Cây trúc mây|Trúc quân tử|truc may truc quan tu|truc may; Hoa mai chiếu thủy|mai chieu thuy; Hoa sống đời; Hoa thanh liễu|thanh lieu; Hoa violet (Hoa phi yến)|Hoa violet|Hoa phi yến|violet hoa phi yen|violet|phi yen; Hoa đào đông đỏ|dao dong|dao dong do
K: Hoa bạch mai (Nhất chi mai)|Hoa bạch mai|Nhất chi mai|bach mai|bach mai nhat chi mai; Hoa trà my

// vn_lang_009 (krillion_vn_dives.json)
# Kể tên một câu tục ngữ Việt Nam về kinh nghiệm sống, lao động, học tập hoặc thời tiết ~ Tính các câu tục ngữ đúc kết kinh nghiệm dân gian quen thuộc của người Việt
P: Có công mài sắt, có ngày nên kim; Học ăn, học nói, học gói, học mở; Thất bại là mẹ thành công; Uống nước nhớ nguồn; Ăn quả nhớ kẻ trồng cây
T: Chuồn chuồn bay thấp thì mưa, bay cao thì nắng, bay vừa thì râm|chuon chuon bay thap thi mua; Tấc đất tấc vàng; Đêm tháng năm chưa nằm đã sáng, ngày tháng mười chưa cười đã tối|dem thang nam chua nam da sang
S: Bán anh em xa, mua láng giềng gần; Cái nết đánh chết cái đẹp; Giấy rách phải giữ lấy lề; Gần mực thì đen, gần đèn thì sáng|gan muc thi den gan den thi rang; Học thầy không tày học bạn; Không thầy đố mày làm nên; Lá lành đùm lá rách; Lời nói chẳng mất tiền mua, lựa lời mà nói cho vừa lòng nhau|loi noi chang mat tien mua; Lửa thử vàng, gian nan thử sức; Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao|mot cay lam chang nen non; Một miếng khi đói bằng một gói khi no; Nhất nước, nhì phân, tam cần, tứ giống; Nước chảy đá mòn; Thương người như thể thương thân; Tích tiểu thành đại; Tốt gỗ hơn tốt nước sơn; Ác giả ác báo; Ăn trông nồi, ngồi trông hướng; Đi một ngày đàng, học một sàng khôn; Đói cho sạch, rách cho thơm; Ở hiền gặp lành
R: Chớp đông nhay nháy, gà gáy thì mưa; Cơn đằng đông vừa trông vừa chạy; Khéo ăn thì no, khéo co thì ấm; Kiến đen tha trứng lên cao, thế nào cũng có mưa rào rất to|kien den tha trung; Lúa chiêm lấp ló đầu bờ, hễ nghe tiếng sấm phất cờ mà lên|lua chiem lap lo dau bo; Mau sao thì nắng, vắng sao thì mưa; Mất lòng trước, được lòng sau; Năng nhặt chặt bị; Nắng tốt dưa, mưa tốt lúa; Ráng mỡ gà, có nhà thì giữ; Tháng bảy kiến bò, chỉ lo lại lụt; Thứ nhất cận thị, thứ nhì cận giang; Trăng quầng thì hạn, trăng tán thì mưa; Ăn kỹ no lâu, cày sâu tốt lúa
D: Gió bấc hiu hiu, sếu kêu thì rét; Mưa tháng ba hoa đất, mưa tháng tư hư đất; Thẳng mực tàu đau lòng gỗ; Ếch kêu uôm uôm, ao chuôm đầy nước
K: Cơm sôi nhỏ lửa một đời không khê; Trời đang nắng, cỏ gà trắng thì mưa

// vn_geo_010 (krillion_vn_dives.json)
# Kể tên một cửa khẩu biên giới đường bộ của Việt Nam (giáp Trung Quốc, Lào hoặc Campuchia) ~ Tính cả cửa khẩu quốc tế và cửa khẩu chính
P: Cửa khẩu Hữu Nghị|huu nghi; Cửa khẩu Lào Cai|lao cai; Cửa khẩu Móng Cái|mong cai; Cửa khẩu Mộc Bài|moc bai
T: Cửa khẩu Bờ Y; Cửa khẩu Cầu Treo|cau treo; Cửa khẩu Lao Bảo|lao bao
S: Cửa khẩu Cha Lo|cha lo; Cửa khẩu Hoa Lư|hoa lu; Cửa khẩu Hà Tiên|ha tien|xa xia; Cửa khẩu Tân Thanh|tan thanh; Cửa khẩu Tây Trang|tay trang; Cửa khẩu Tịnh Biên|tinh bien
R: Cửa khẩu Dinh Bà|dinh ba; Cửa khẩu Lệ Thanh|le thanh; Cửa khẩu Na Mèo|na meo; Cửa khẩu Nậm Cắn|nam can; Cửa khẩu Thanh Thủy|thanh thuy; Cửa khẩu Tà Lùng|ta lung; Cửa khẩu Xa Mát|xa mat
D: Cửa khẩu Bình Hiệp|binh hiep; Cửa khẩu Chi Ma|chi ma; Cửa khẩu La Lay|la lay; Cửa khẩu Lóng Sập|long sap; Cửa khẩu Ma Lù Thàng|ma lu thang; Cửa khẩu Thường Phước|thuong phuoc; Cửa khẩu Trà Lĩnh|tra linh
K: Cửa khẩu Sóc Giang|soc giang; Cửa khẩu Đắk Ruê|dak rue

// vn_cul_010 (krillion_vn_dives.json)
# Kể tên một trang phục truyền thống của người Việt hoặc các dân tộc tại Việt Nam ~ Tính cả áo, khăn, nón và trang phục cổ phục
P: Nón lá; Áo bà ba; Áo dài; Áo tứ thân
T: Khăn rằn; Áo Nhật Bình|nhat binh; Áo ngũ thân
S: Khăn đóng (Khăn xếp)|Khăn đóng|Khăn xếp; Nón quai thao|non ba tam; Áo tấc; Áo yếm|yem dao
R: Guốc mộc; Khăn mỏ quạ; Khăn piêu (người Thái)|Khăn piêu|người Thái; Áo chàm (người Tày/Nùng)|Áo chàm|nguoi tay|nung; Áo giao lĩnh|giao linh; Áo viên lĩnh|vien linh; Áo đối khâm|doi kham
D: Hài thêu; Khố (dân tộc Tây Nguyên)|Khố|dân tộc Tây Nguyên; Váy đụp; Áo mã tiên; Áo trực lĩnh|truc linh
K: Nón ngựa Phú Gia|non ngua; Áo Mệnh phụ (Phượng bào)|Áo Mệnh phụ|Phượng bào

// vn_his_008 (krillion_vn_dives.json)
# Kể tên một di tích lịch sử cách mạng hoặc địa chỉ đỏ nổi tiếng tại Việt Nam ~ Tính các di tích gắn với phong trào yêu nước và hai cuộc kháng chiến thế kỷ XX
P: Bến Nhà Rồng|nha rong; Dinh Độc Lập|hoi truong thong nhat; Nhà tù Hỏa Lò|hoa lo; Địa đạo Củ Chi|cu chi
T: Hang Pác Bó|pac bo|suoi le nin; Ngã ba Đồng Lộc|dong loc; Nhà tù Côn Đảo|con dao; Đồi A1 (Điện Biên Phủ)|Đồi A1|Điện Biên Phủ
S: Cầu Hiền Lương - Sông Bến Hải|cau hien luong; Khu di tích Tân Trào|tan trao|cay da tan trao; Làng Sen (Kim Liên)|Làng Sen|Kim Liên|sen kim lien; Nghĩa trang Trường Sơn; Nhà tù Phú Quốc; Thành cổ Quảng Trị|quang tri; Địa đạo Vịnh Mốc
R: ATK Định Hóa|dinh hoa; Bến không số Vũng Rô|ben tau khong so|vung ro; Căn cứ Trung ương Cục miền Nam|trung uong cuc mien nam; Hầm Đờ Cát (De Castries)|Hầm Đờ Cát|De Castries; Khu di tích Truông Bồn|truong bon; Nhà tù Sơn La; Rừng Trần Hưng Đạo
D: Bến Nghiêng (Đồ Sơn)|Bến Nghiêng|Đồ Sơn; Khu di tích Đền Bến Dược|ben duoc; Ngục Kon Tum; Nhà số 48 Hàng Ngang|48 hang ngang; Đài tưởng niệm Khâm Thiên|kham thien
K: Bến Lộc An|loc an; Căng Bắc Mê

// vn_lang_008 (krillion_vn_dives.json)
# Kể tên một họ (dòng họ) phổ biến của người Việt Nam ~ Tính các họ thật có mặt tại Việt Nam
P: Hoàng / Huỳnh|Hoàng|Huỳnh; Lê; Nguyễn; Phạm; Trần
T: Phan; Vũ / Võ; Đặng
S: Bùi; Dương; Hồ; Lý; Mai; Ngô; Trương; Trịnh; Đinh; Đoàn; Đào; Đỗ
R: Cao; Chu; Châu; Giàng; Hà; Lâm; Lương; Nông; Phùng; Quách; Thái; Triệu; Tô; Tăng; Tạ; Vương
D: Bạch; Công Tằng Tôn Nữ|ton nu; Cù; Diệp; Hứa; Khúc; Kiều; La; Lục; Mạc; Nghiêm; Sùng; Tôn Thất
K: Ngụy; Uông

// vn_pop_014 (krillion_vn_dives.json)
# Kể tên một bài hát thiếu nhi Việt Nam kinh điển mà hầu hết trẻ em đều từng hát ~ Tính các ca khúc thiếu nhi Việt Nam quen thuộc ở trường mầm non và tiểu học
P: Bà ơi bà (Cháu yêu bà)|Bà ơi bà|Cháu yêu bà; Cháu lên ba; Con cò bé bé|co be be; Cả nhà thương nhau; Kìa con bướm vàng; Một con vịt
T: Bắc kim thang; Chiếc đèn ông sao; Chú voi con ở Bản Đôn|chu voi con
S: Ai yêu Bác Hồ Chí Minh hơn thiếu niên nhi đồng|ai yeu bac ho chi minh; Ba ngọn nến lung linh; Bống bống bang bang; Bụi phấn; Cháu đi mẫu giáo; Chú ếch con; Con chim non|chim non; Em là bông hồng nhỏ; Em yêu trường em; Em đi mẫu giáo; Lý cây xanh; Lớp chúng ta đoàn kết; Ngày đầu tiên đi học; Như có Bác trong ngày đại thắng; Rước đèn tháng Tám; Rửa mặt như mèo; Trống cơm; Tập thể dục buổi sáng; Đi học; Đàn gà trong sân
R: Chim vành khuyên; Cho con; Cùng múa hát dưới trăng; Em đi chơi thuyền; Gia đình nhỏ, hạnh phúc to; Hạt gạo làng ta; Reo vang bình minh; Đếm sao; Đội kèn tí hon
D: Bác đưa thư vui tính; Chú mèo con (Mèo con đi học)|Chú mèo con|Mèo con đi học; Màu áo chú bộ đội; Tiếng ve gọi hè|ve goi he; Đưa cơm cho mẹ đi cày
K: Bàn tay mẹ; Tiếng chào theo em|chao theo em

// vn_food_009 (krillion_vn_dives.json)
# Kể tên một món ăn vặt đường phố quen thuộc ở Việt Nam ~ Tính các món ăn nhẹ bán ở vỉa hè, cổng trường, chợ đêm
P: Bánh tráng nướng|pizza da lat; Bánh tráng trộn; Cá viên chiên|xien ban; Hột vịt lộn (Trứng vịt lộn)|Hột vịt lộn|Trứng vịt lộn; Nem chua rán
T: Bánh mì nướng muối ớt; Bột chiên; Ốc luộc|oc hut|oc len xao dua
S: Bánh gối; Bánh rán mặn; Bánh tráng cuốn; Bắp xào|ngo xao tep; Cóc dầm; Gỏi khô bò|nom bo kho; Phá lấu; Trứng cút lộn xào me|cut lon xao me; Tào phớ (Tàu hũ)|Tào phớ|Tàu hũ|tau hu nuoc duong; Xoài lắc
R: Bánh kẹp lá dứa; Bánh mì chảo; Bánh mì que Hải Phòng|banh mi que; Bánh tiêu; Bánh tráng kẹp Đà Nẵng|banh trang kep; Chuối chiên; Chuối nếp nướng; Kem Tràng Tiền; Kem bơ Đà Lạt|kem bo; Khoai lang lắc; Sữa chua mít
D: Bánh bột lọc chiên; Bánh đa nướng; Bánh đúc nóng; Chè khúc bạch; Trứng nướng Thái Lan|trung nuong
K: Bánh tai yến; Bánh ống lá dứa

// vn_genz_017 (krillion_vn_dives.json)
# Kể tên một tổ đội Rap, nhóm Hip-Hop hoặc hãng thu âm / công ty âm nhạc nổi tiếng tại Việt Nam ~ Tính các tổ đội Underground, crew Hip-Hop hoặc label âm nhạc có hoạt động nổi bật tại VN
P: GERDNANG; M-TP Entertainment; Rapital; SpaceSpeakers
T: G-Fam; LadyKillah; OTD|otd gang
S: 1337 Battle; 1989s Entertainment|1989s; 95G (95Generation)|95G|95Generation; Bạn Có Tài Mà|bctm; DCOD; Hustlang|hustlang gang; S.HUBE Label|shube; St.319 Entertainment|st319; TaynguyenSound; Tổ Quạ (Crow On Hyenas)|Tổ Quạ|Crow On Hyenas; Under The Hood; WePro Entertainment|wepro
R: 420 Entertainment|420 ent; B2C|b2c rap; EvB Records; FSR (Free Spirit Rap)|FSR|Free Spirit Rap; GVR (Genius Viet Rap)|GVR|Genius Viet Rap; Hazard Clique; LOCOBoiz; M.A.D Production; Northside|northside rap; Southside (SSR)|Southside|SSR; Young Pilots
D: 52Hz / Nhạc Của Trang|52Hz|Nhạc Của Trang; Dark Team; Goemon; Lớp 13; Ocean M.O.B; VietDragon (VD)|VietDragon; X-Team
K: D.C.S (Đường Cùng Squad)|D.C.S|Đường Cùng Squad|cung squad; G-Family (G-Fam đời đầu)|G-Family|G-Fam đời đầu; Sài Gòn Rapperz

// vn_cul_009 (krillion_vn_dives.json)
# Kể tên một phong tục hoặc hoạt động truyền thống vào dịp Tết Nguyên Đán ở Việt Nam ~ Tính các hoạt động từ 23 tháng Chạp đến rằm tháng Giêng
P: Chúc Tết|di chuc tet; Cúng ông Công ông Táo|ong cong ong tao|cung tao quan; Gói bánh chưng / bánh tét|Gói bánh chưng|bánh tét|goi banh tet; Lì xì (Mừng tuổi)|Lì xì|Mừng tuổi; Xông đất (Đạp đất)|Xông đất|Đạp đất|xong nha
T: Hái lộc đầu năm|hai loc; Xin chữ ông đồ|xin chu|cho chu; Đi chùa cầu an|le chua dau nam
S: Chơi hoa đào / hoa mai|Chơi hoa đào|hoa mai|mua hoa dao|mua hoa mai; Chưng mâm ngũ quả|mam ngu qua; Cúng giao thừa|giao thua; Cúng tất niên|tat nien; Dọn dẹp nhà cửa đón Tết|don nha don tet; Múa lân sư rồng|mua lan; Thả cá chép; Tảo mộ|chap mo; Xem bắn pháo hoa|ban phao hoa; Đi chợ hoa Tết|cho hoa; Đánh bài tiến lên / bầu cua|Đánh bài tiến lên|bầu cua|choi bau cua
R: Dựng cây nêu|cay neu; Hóa vàng; Khai bút đầu xuân|khai but; Kiêng quét nhà mùng 1|kieng quet nha; Mua muối đầu năm|mua muoi; Treo câu đối đỏ|cau doi tet; Tắm lá mùi già|nuoc mui gia; Xuất hành đầu năm|xuat hanh
D: Cúng khai hạ (Hạ nêu)|Cúng khai hạ|Hạ nêu|le khai ha; Cúng rước ông bà|ruoc ong ba
K: Tục rắc vôi bột bốn góc nhà|rac voi bot; Tục ăn trầu mời Tết|moi trau ngay tet

// vn_nat_010 (krillion_vn_dives.json)
# Kể tên một loài chim, côn trùng hoặc sinh vật nhỏ quen thuộc ở làng quê Việt Nam ~ Tính các loài sinh vật đồng quê gần gũi với tuổi thơ và văn hóa dân gian Việt Nam
P: Con chim sẻ|chim se; Con chuồn chuồn|chuon chuon; Con cò (Cò trắng)|Con cò|Cò trắng|co co trang; Con dế mèn|de men; Con ve sầu|ve sau
T: Con bìm bịp|bim bip; Con cuốc (Chim cuốc)|Con cuốc|Chim cuốc|cuoc chim cuoc|cuoc; Con đom đóm|dom dom
S: Con bướm|buom; Con bọ ngựa|bo ngua; Con chim bói cá|boi ca|chim boi ca; Con chim chào mào|chao mao|chim chao mao; Con chim chích chòe|chich choe|chim chich choe; Con chim cu gáy|cu gay|chim cu gay; Con chim họa mi|hoa mi|chim hoa mi; Con chim sáo|chim sao; Con chim sơn ca|son ca|chim son ca; Con chim tu hú|tu hu|chim tu hu; Con chim vành khuyên|vanh khuyen|chim vanh khuyen; Con chim én|chim en; Con cua đồng|cua dong; Con cào cào / Châu chấu|Con cào cào|Châu chấu|cao cao|cao cao chau chau; Con cóc; Con kiến|kien; Con ong mật / Ong vò vẽ|Con ong mật|Ong vò vẽ|con ong|ong mat ong vo ve|ong mat; Con thạch sùng (Thằn lằn)|Con thạch sùng|Thằn lằn|thach sung|thach sung than lan; Con tắc kè|tac ke; Con ếch / Con nhái|Con ếch|Con nhái|ech con nhai|nhai; Con ễnh ương|enh uong; Con ốc bươu vàng / Ốc nhồi|Con ốc bươu vàng|Ốc nhồi|oc buou|oc buou vang oc nhoi|oc buou vang
R: Con bọ cạp|bo cap; Con bọ hung|bo hung; Con bọ rùa|bo rua; Con bọ xít|bo xit; Con chim chìa vôi|chia voi|chim chia voi; Con chim sâu|chim sau; Con chim đa đa|da da|chim da da; Con cuốn chiếu|cuon chieu; Con cà cuống|ca cuong; Con cút (Chim cút)|Con cút|Chim cút|cut chim cut; Con diệc|diec; Con kiến càng|kien cang; Con rết; Con sâu róm|sau rom; Con vạc
D: Con chim khách|chim khach; Con dế trũi|de trui; Con niềng niễng|nieng nieng
K: Con bù xè|bu xe; Con bọ nẹt|bo net

// vn_genz_035 (krillion_vn_dives.json)
# Kể tên một bản nhạc, đoạn sound hoặc bài nhạc chế từng phủ sóng TikTok Việt Nam ~ Tính các ca khúc, bản remix hoặc nhạc chế được dùng làm nhạc nền video phổ biến trên TikTok VN
P: Bên Trên Tầng Lầu; Bắc Bling|bac bling hoa minzy; Cắt Đôi Nỗi Sầu; Hai Phút Hơn (2 Phút Hơn)|Hai Phút Hơn|2 Phút Hơn; See Tình|see tinh hoang thuy linh; À Lôi|a loi double2t
T: Bật Tình Yêu Lên; Ghen Cô Vy; Waiting For You; Đừng Làm Trái Tim Anh Đau
S: Ai Chung Tình Được Mãi; Bo Xì Bo; Cô Thắm Không Về; Cứ Chill Thôi; Dạ Vũ|da vu tang duy tan; Kém Duyên; Kẹo Bông Gòn; Lệ Lưu Ly; Mang Tiền Về Cho Mẹ; Mượn Rượu Tỏ Tình; Một Vòng Việt Nam; Ngây Thơ; Rồi Tới Luôn; Tình Bạn Diệu Kỳ; Từng Quen; Đi Đu Đưa Đi; Đế Vương; Để Mị Nói Cho Mà Nghe; Ưng Quá Chừng
R: Anh Đánh Rơi Người Yêu Này; Bigcityboi; Chạy Về Khóc Với Anh; Em Là Nhất; Hào Khí Việt Nam; Khuê Mộc Lang; Mèo Méo Meo Mèo Meo|meo meo meo; Thích Em Hơi Nhiều; Thế Thái; Tết Đong Đầy; Đưa Tay Đây Nào
D: Cứ Ngỡ Là Anh; Mặt Mộc; Nhật Ký Của Mẹ (Remix / Cover)|Nhật Ký Của Mẹ|remix|cover; Sức Mạnh Của Sao Đỏ (Nhạc Chế Hậu Hoàng)|Sức Mạnh Của Sao Đỏ|Nhạc Chế Hậu Hoàng; Đại Ca Lớp 12A (Vanh Leg)|Đại Ca Lớp 12A|Vanh Leg
K: Bống Bống Bang Bang (Speed up)|Bống Bống Bang Bang|Speed up; Dịu Dàng Em Đến

// vn_food_008 (krillion_vn_dives.json)
# Kể tên một món ăn thường có trên mâm cỗ Tết cổ truyền của người Việt (Bắc, Trung hoặc Nam) ~ Tính các món chính, món ăn kèm và món mứt truyền thống ngày Tết
P: Bánh chưng; Bánh tét; Gà luộc|ga luoc la chanh; Thịt kho tàu|thit kho trung|thit kho hot vit
T: Canh khổ qua nhồi thịt|canh kho qua; Dưa hành|cu kieu; Thịt đông
S: Canh măng móng giò|canh mang; Dưa món; Giò lụa (Chả lụa)|Giò lụa|Chả lụa; Giò thủ (Giò xào)|Giò thủ|Giò xào; Lạp xưởng; Mứt dừa; Nem rán (Chả giò)|Nem rán|Chả giò; Xôi gấc
R: Canh bóng thả|canh bong; Chả quế; Gỏi ngó sen; Miến nấu lòng gà|canh mien; Mứt bí; Mứt gừng; Mứt sen; Nem chua; Thịt ngâm nước mắm|thit heo ngam mam; Tré|tre hue|tre binh dinh
D: Bánh thuẫn; Bò kho mật mía|bo kho mat mia nghe an; Chả chìa; Mọc vân ám; Mứt hạt bàng; Nộm sứa; Thịt nấu đông chân giò; Tôm chua thịt luộc
K: Bánh in Huế; Vây cá nấu măng|bat tran

// vn_genz_016 (krillion_vn_dives.json)
# Kể tên một bài hát Rap Việt kinh điển (từ Underground, Cypher đến Rap Việt / Melodic Rap) ~ Tính các bản rap hoặc pop-rap tiếng Việt nổi tiếng của cộng đồng Hip-Hop & khán giả Việt
P: Bigcityboi; Lối Nhỏ|loi nho den vau; Mượn Rượu Tỏ Tình; Người Lạ Ơi; Thu Cuối; Đi Về Nhà
T: Anh Đếch Cần Gì Nhiều Ngoài Em; Ex's Hate Me|ex hate me; Thủ Đô Cypher; Đánh Đổi|danh doi obito
S: Bắc Bling; Bốc Bát Họ; Cao Ốc 20; Chìm Sâu; Chạy|chay wowy; Cắt Kéo Trên Lênin; Khu Tao Sống; Ngủ Một Mình; Rap Chậm Thôi; Simple Love|simple love obito; Trốn Tìm; Tán Gái 101; Tán Gái 505; Tại Vì Sao|tai vi sao mck; Vệ Tinh; À Lôi; Đưa Nhau Đi Trốn
R: 100 Ngày Hạ|tram ngay ha; Anh Đã Ổn Hơn; Chuyện Của Grimm; Con Cáo Và Chùm Nho|cao va chum nho; Cây Thời Gian|thoi gian; Côn Đồ Trên Con Đò|do tren con do; Công Chúa Và Phù Thủy; Giàu Nhất Khu Phù Hoa; Lớn Rồi|lon roi dsk; Nước Ngọt|nuoc ngot cam; Sảnh Rồng; Tiền Nhiều Để Làm Gì; Tây Thi; Tứ Phương Bất Bại; Độc Freestyle
D: Bát Quái; Lục Tỉnh Nam Kỳ; Mắt Biếc|mat biec rap; Ngày Tàn|ngay tan dsk; Nắng Chiều; Sao Băng Trung Đông; Thất Đức; Trong Veo; Tuyển Bạn Gái; Đi Qua Hoa Cúc; Đồ Ngon
K: 4321; Lừa Bịp Homie; N584

// vn_cul_008 (krillion_vn_dives.json)
# Kể tên một nghi lễ hoặc tục lệ trong đám cưới truyền thống của người Việt ~ Tính các lễ từ lúc tìm hiểu đến sau ngày cưới
P: Lễ dạm ngõ|xem mat; Lễ rước dâu (Vu quy / Tân hôn)|Lễ rước dâu|le cuoi|vu quy|tan hon; Lễ ăn hỏi (Đính hôn)|Lễ ăn hỏi|Đính hôn
T: Lễ gia tiên|cung gia tien; Lễ lại mặt|nhi hy
S: Lễ hợp cẩn (Uống rượu giao bôi)|Lễ hợp cẩn|Uống rượu giao bôi|giao boi; Lễ lên đèn; Lễ nạp tài (Thách cưới)|Lễ nạp tài|Thách cưới; Lễ rước tráp (Bưng quả)|Lễ rước tráp|Bưng quả|be trap; Lễ thành hôn; Lễ trao nhẫn cưới|trao nhan; Lễ xin dâu
R: Lễ báo hỷ; Lễ cheo (Nộp cheo)|Lễ cheo|Nộp cheo; Lễ nạp cát; Lễ thân nghinh; Lễ thỉnh kỳ; Lễ trải chiếu (Trải giường cưới)|Lễ trải chiếu|Trải giường cưới|trai giuong; Lễ vấn danh
D: Lễ rể phụ / phù dâu|Lễ rể phụ|phù dâu|phu dau phu re; Lễ tơ hồng (Cúng Ông Tơ Bà Nguyệt)|Lễ tơ hồng|Cúng Ông Tơ Bà Nguyệt; Tục giấu hoa cưới / không ngoái lại|Tục giấu hoa cưới|không ngoái lại; Tục đốt vía / bước qua chậu lửa|Tục đốt vía|bước qua chậu lửa
K: Lễ nạp trưng; Lễ phạt mộc

// vn_life_008 (krillion_vn_dives.json)
# Kể tên một loại xe cộ hoặc phương tiện giao thông quen thuộc tại Việt Nam (xưa và nay) ~ Tính các phương tiện đường bộ, đường thủy, đường sắt phổ biến ở Việt Nam
P: Xe buýt|xe bus; Xe máy (Xe gắn máy)|Xe máy|Xe gắn máy|xe honda; Xe đạp; Xích lô
T: Thuyền thúng; Xe ba gác|ba gac; Xe lam; Xe ôm|xe om cong nghe
S: Ghe bầu / Ghe tam bản|Ghe bầu|Ghe tam bản; Phà; Tàu hỏa (Tàu Thống Nhất)|Tàu hỏa|Tàu Thống Nhất|xe lua; Tàu điện trên cao (Metro)|Tàu điện trên cao|Metro|tau dien; Vỏ lãi; Xe Wave|honda wave; Xe khách giường nằm|xe giuong nam|xe khach; Xe máy điện; Xe taxi|taxi; Xe đạp điện; Xuồng ba lá
R: Cáp treo; Tàu cao tốc (Cánh ngầm)|Tàu cao tốc|Cánh ngầm|tau canh ngam; Tàu điện leng keng (Hà Nội xưa)|Tàu điện leng keng|Hà Nội xưa; Xe Cub (Honda Super Cub)|Xe Cub|Honda Super Cub; Xe Dream|honda dream; Xe bán tải; Xe công nông|cong nong; Xe kéo tay|xe keo; Xe lôi; Xe ngựa; Xe trâu / Xe bò|Xe trâu|Xe bò
D: Bè mảng (Bè tre)|Bè mảng|Bè tre; Xe U-oát (UAZ)|Xe U-oát|UAZ; Xe Win (Honda Win)|Xe Win|Honda Win; Xe cút kít; Xe cải tiến; Xe thổ mộ; Đò ngang
K: Xe quệt (Xe kéo lúa miền Tây)|Xe quệt|Xe kéo lúa miền Tây; Độc mộc (Thuyền độc mộc)|Độc mộc|Thuyền độc mộc

// vn_genz_015 (krillion_vn_dives.json)
# Kể tên một rapper Việt Nam (từ Underground đến Rap Việt / Mainstream) ~ Tính các rapper hoạt động tại Việt Nam hoặc trong cộng đồng Rap Việt qua các thế hệ
P: Binz|xuan dan; HIEUTHUHAI|tran minh hieu; Karik; MCK|rpt mck|nghiem vu hoang long|ngeo; Suboi; Đen Vâu|nguyen duc cuong
T: B Ray|bao tran; Low G|nguyen hoang long; Rhymastic|vu duc thien; tlinh|thao linh
S: 16 Typh; 24k.Right|bang co tay; Andree Right Hand|andree|anh bau; Bình Gold; Double2T|bui xuan truong; Dế Choắt|chau hai minh; GDucky|vit vang; HURRYKNG|pham bao khang; JustaTee|nguyen thanh tuan; Lăng LD; Negav|dang thanh an; Obito|ly quoc phong; Pháo|nguyen dieu huyen; Pháp Kiều; Phúc Du; RHYDER|quang anh rhyder; Ricky Star; Seachains; Thành Draw; Wxrdie|pham nam hai
R: BigDaddy; Blacka|vu hoang; DSK|tran minh quang; Dangrangto|tran la thanh; Gill; ICD|pham ngoc huy; LK|lil knight|nguyen ky anh; Lil Wuyn; Liu Grace; Minh Lai; RPT Gonzo|gonzo|thay nam; RichChoi; Robber|hustlang robber|le minh hai; Rtee; Sol7|thay bay; Tage|vu tuan huy; Tez; Táo; Wowy|lao dai; Đạt Maniac|tran son dat
D: Acym; Cam|cam rap; Dick|huynh cong hieu; Hưng Cao (MC ILL)|Hưng Cao|MC ILL; Kimmese; Lil Shady; Nah|nguyen vu son; Orijinn; Pjpo; VSoul; Young H; Yuno Bigboi
K: Bâu|bau rap; Gió|gio rap; Queen B

// vn_cul_007 (krillion_vn_dives.json)
# Kể tên một ngôi chùa, đền, miếu hoặc nhà thờ nổi tiếng tại Việt Nam ~ Tính các công trình tôn giáo, tín ngưỡng có tên riêng cụ thể
P: Chùa Bái Đính; Chùa Hương; Chùa Một Cột|dien huu; Chùa Thiên Mụ|chua linh mu; Nhà thờ Đức Bà Sài Gòn|nha tho duc ba
T: Chùa Tam Chúc; Chùa Trấn Quốc; Nhà thờ Lớn Hà Nội|nha tho lon; Văn Miếu - Quốc Tử Giám|van mieu
S: Chùa Dơi (Sóc Trăng)|Chùa Dơi|Sóc Trăng; Chùa Linh Ứng (Đà Nẵng)|Chùa Linh Ứng|Đà Nẵng; Chùa Vĩnh Nghiêm; Chùa Vĩnh Tràng; Miếu Bà Chúa Xứ núi Sam|mieu ba chua xu; Thánh thất Cao Đài Tây Ninh|toa thanh tay ninh; Đền Hùng; Đền Ngọc Sơn; Đền Trần
R: Chùa Bút Tháp; Chùa Dâu (Bắc Ninh)|Chùa Dâu|Bắc Ninh; Chùa Giác Lâm; Chùa Keo (Thái Bình)|Chùa Keo|Thái Bình; Chùa Ngọc Hoàng|chua phuoc hai; Chùa Thầy; Chùa Tây Phương; Nhà thờ Con Gà (Đà Lạt)|Nhà thờ Con Gà|Đà Lạt; Nhà thờ Mằng Lăng; Nhà thờ Đá Phát Diệm|nha tho phat diem; Đền Quán Thánh
D: Chùa Bổ Đà; Chùa Hang (Trà Vinh)|Chùa Hang|Trà Vinh; Chùa Xiêm Cán; Nhà thờ Gỗ Kon Tum|nha tho go; Đền Bạch Mã; Đền Kim Liên; Đền Voi Phục
K: Chùa Phổ Minh; Đình Bảng (Đình làng Đình Bảng)|Đình Bảng|Đình làng Đình Bảng

// vn_life_007 (krillion_vn_dives.json)
# Kể tên một loại chợ đặc trưng hoặc ngôi chợ nổi tiếng tại Việt Nam ~ Tính các ngôi chợ có tên riêng nổi tiếng hoặc các chợ nổi/chợ phiên nổi tiếng
P: Chợ Bến Thành|ben thanh; Chợ nổi Cái Răng|cai rang|noi cai rang; Chợ Đà Lạt|cho am phu|da lat; Chợ Đồng Xuân|dong xuan
T: Chợ Hàn (Đà Nẵng)|Chợ Hàn|Đà Nẵng|han da nang; Chợ tình Khâu Vai|khau vai; Chợ Đông Ba (Huế)|Chợ Đông Ba|Huế|dong ba|dong ba hue
S: Chợ Bình Tây (Chợ Lớn)|Chợ Bình Tây|Chợ Lớn|binh tay cho lon|binh tay; Chợ Ninh Hiệp|ninh hiep; Chợ hoa Quảng Bá|quang ba|hoa quang ba; Chợ nổi Cái Bè|cai be|noi cai be; Chợ nổi Ngã Bảy (Phụng Hiệp)|Chợ nổi Ngã Bảy|Phụng Hiệp|nga bay|noi nga bay phung hiep|noi nga bay; Chợ nổi Ngã Năm|nga nam|noi nga nam; Chợ phiên Bắc Hà|cho bac ha|phien bac ha; Chợ phiên Đồng Văn|cho dong van|phien dong van; Chợ Đầm (Nha Trang)|Chợ Đầm|Nha Trang
R: Chợ An Đông|an dong; Chợ Bà Chiểu|ba chieu; Chợ Châu Đốc|chau doc; Chợ Dương Đông (Phú Quốc)|Chợ Dương Đông|Phú Quốc|duong dong|duong dong phu quoc; Chợ Hàng Da|hang da; Chợ Hôm (Đức Viên)|Chợ Hôm|Đức Viên|hom duc vien; Chợ Hạnh Thông Tây|hanh thong tay; Chợ Long Biên|long bien; Chợ Mơ; Chợ Tân Định|tan dinh; Chợ Viềng (Nam Định)|Chợ Viềng|Nam Định|vieng nam dinh|vieng; Chợ phiên Cán Cấu|can cau|phien can cau
D: Chợ Ga (Vinh)|Chợ Ga|Vinh|ga vinh; Chợ Sắt (Hải Phòng)|Chợ Sắt|Hải Phòng|sat hai phong; Chợ nổi Long Xuyên|noi long xuyen; Chợ nổi Phong Điền|noi phong dien
K: Chợ Gò (Bình Định)|Chợ Gò|Bình Định|cho go truong uc|go binh dinh; Chợ Ma (Định Yên)|Chợ Ma|Định Yên|cho chieu dinh yen|ma dinh yen

// vn_his_007 (krillion_vn_dives.json)
# Kể tên một nhân vật nữ nổi tiếng trong lịch sử Việt Nam (từ thời cổ đại đến thế kỷ XX) ~ Tính các nhân vật lịch sử có thật (nữ tướng, hoàng hậu, thái hậu, nhà cách mạng, nhà thơ)
P: Bà Triệu|trieu thi trinh; Trưng Nhị; Trưng Trắc|hai ba trung; Võ Thị Sáu
T: Bùi Thị Xuân; Hồ Xuân Hương; Nam Phương Hoàng hậu|nam phuong|nguyen huu thi lan; Nguyên phi Ỷ Lan|y lan|le thi yen
S: Bà Huyện Thanh Quan|nguyen thi hinh; Công chúa Huyền Trân|huyen tran; Lý Chiêu Hoàng; Nguyễn Thị Bình|ba nguyen thi binh; Nguyễn Thị Minh Khai; Nguyễn Thị Định|co ba dinh; Thái hậu Dương Vân Nga|duong van nga; Đoàn Thị Điểm
R: Chị Út Tịch|nguyen thi ut|ut tich; Công chúa Ngọc Hân|le ngoc han; Lê Chân|nu tuong le chan; Mẹ Suốt|nguyen thi suot; Nguyễn Thị Thập; Sương Nguyệt Anh; Từ Dũ Thái hậu|tu du|pham thi hang; Đặng Thùy Trâm|bac si dang thuy tram
D: Hoàng Ngân|pham thi van; Nguyễn Thị Chiên; Ngọc Bảo; Thánh Thiên công chúa|thanh thien; Đặng Thị Nhu|ba ba can
K: An Tư công chúa; Bà Nguyễn Thị Bích Châu|che thang phu nhan|nguyen thi bich chau

// vn_pop_013 (krillion_vn_dives.json)
# Kể tên một ca khúc nhạc Bolero / nhạc vàng kinh điển được yêu thích tại Việt Nam ~ Tính các bản nhạc trữ tình Bolero, nhạc vàng quen thuộc trên sân khấu và karaoke Việt Nam
P: Duyên phận; Sầu tím thiệp hồng; Vùng lá me bay; Về đâu mái tóc người thương; Đắp mộ cuộc tình
T: Chuyến tàu hoàng hôn; Gõ cửa trái tim; Nửa đêm ngoài phố; Thành phố buồn
S: Ai khổ vì ai; Con đường xưa em đi|duong xua em di; Hai lối mộng; Hàn Mặc Tử (Trần Thiện Thanh)|Hàn Mặc Tử|Trần Thiện Thanh; Lâu đài tình ái; Lại nhớ người yêu; Mưa nửa đêm; Người yêu cô đơn; Nối lại tình xưa; Sầu lẻ bóng; Tàu đêm năm cũ; Tình nghèo có nhau; Đêm buồn tỉnh lẻ; Đồi thông hai mộ
R: Bông điên điển (nhạc)|Bông điên điển|nhạc; Chuyện giàn thiên lý; Chuyện hoa sim; Chờ đông; Giã từ; Hoa nở về đêm|no ve dem; Không bao giờ quên anh; Linh hồn tượng đá; Lưu bút ngày xanh; Mùa thu lá bay; Mưa rừng; Nhớ nhau hoài; Phố đêm; Trả lại thời gian; Áo em chưa mặc một lần; Đêm đông; Đường tình đôi ngả|tinh doi nga
D: Nhật ký đời tôi; Quán nửa khuya; Tình nhỏ mau quên; Xin gọi nhau là cố nhân
K: Thư xuân trên rừng cao; Đèn khuya

// vn_pop_011 (krillion_vn_dives.json)
# Kể tên một ca khúc nhạc đỏ (nhạc cách mạng) hoặc nhạc quê hương kinh điển của Việt Nam ~ Tính các ca khúc nổi tiếng gắn liền với lịch sử và quê hương đất nước Việt Nam
P: Cô gái mở đường; Như có Bác trong ngày đại thắng|nhu co bac ho trong ngay vui dai thang; Tiến quân ca (Quốc ca)|Tiến quân ca|Quốc ca; Đất nước trọn niềm vui
T: Màu hoa đỏ; Nối vòng tay lớn; Trường Sơn Đông Trường Sơn Tây
S: Bài ca không quên; Bác đang cùng chúng cháu hành quân; Bước chân trên dải Trường Sơn; Chiếc gậy Trường Sơn; Chào em cô gái Lam Hồng; Giải phóng Điện Biên; Hò kéo pháo; Khát vọng tuổi trẻ; Mùa xuân trên thành phố Hồ Chí Minh; Một vòng Việt Nam; Tiến về Hà Nội; Tiến về Sài Gòn; Tàu anh qua núi; Tổ quốc gọi tên mình; Tự nguyện; Đất nước (Phạm Minh Tuấn)|Đất nước|Phạm Minh Tuấn
R: Ca ngợi Hồ Chủ tịch; Dậy mà đi; Giai điệu Tổ quốc; Hà Nội niềm tin và hy vọng; Lá xanh; Lá đỏ; Lên đàng; Sợi nhớ sợi thương; Vết chân tròn trên cát; Ở hai đầu nỗi nhớ
D: Cỏ non Thành cổ; Hành khúc ngày và đêm; Linh thiêng Việt Nam; Người Hà Nội; Đêm Trường Sơn nhớ Bác; Đường chúng ta đi|chung ta di
K: Sông Đăkrông mùa xuân về|song dakrong; Tiếng đàn Ta Lư|ta lu|dan ta lu

// vn_nat_008 (krillion_vn_dives.json)
# Kể tên một loại hải sản (tôm, cua, mực, ghẹ, cá...) nổi tiếng của vùng biển Việt Nam ~ Tính các loại hải sản ăn được phổ biến ở các vùng biển Việt Nam
P: Bạch tuộc; Cua biển (Cua Cà Mau)|Cua biển|Cua Cà Mau; Ghẹ xanh; Mực ống / Mực lá|Mực ống|Mực lá; Tôm hùm (Tôm hùm Bình Ba / Phú Yên)|Tôm hùm|tom hum binh ba|phu yen
T: Bề bề (Tôm tít)|Bề bề|Tôm tít; Cua huỳnh đế; Nhum biển (Cầu gai)|Nhum biển|Cầu gai; Tôm sú
S: Cá chim biển; Cá mú (Cá song)|Cá mú|Cá song; Cá ngừ đại dương|ca ngu; Cá nục; Cá thu; Cá trích; Hàu sữa; Mực nang; Mực sim; Mực trứng; Nghêu (Ngao)|Nghêu|Ngao; Sò huyết; Sò điệp; Tôm càng xanh; Tôm thẻ chân trắng|tom the; Ốc hương
R: Bào ngư; Cá bò hòm; Cá bớp; Cá chuồn; Cá dìa; Cá khoai; Cá mặt quỷ; Cá đối; Cồi biên mai|bien mai; Hải sâm; Sam biển; Sá sùng (Địa sâm)|Sá sùng|Địa sâm; Sứa biển; Tu hài; Tôm mũ ni; Ốc vú nàng
D: Cá chìa vôi; Còng gió; Ghẹ mặt trăng; Rạm biển
K: Cua đá Cù Lao Chàm|cua da; Ngán (Quảng Ninh)|Ngán|Quảng Ninh|con ngan

// vn_lit_006 (krillion_vn_dives.json)
# Kể tên một câu ca dao hoặc bài hát đồng dao quen thuộc của Việt Nam ~ Tính các câu ca dao mở đầu nổi tiếng hoặc bài đồng dao trẻ em Việt Nam
P: Bầu ơi thương lấy bí cùng; Chi chi chành chành; Công cha như núi Thái Sơn; Rồng rắn lên mây; Trong đầm gì đẹp bằng sen
T: Dung dăng dung dẻ; Kéo cưa lừa xẻ; Nu na nu nống
S: Anh đi anh nhớ quê nhà; Bắc kim thang; Con cò bay lả bay la|co bay la bay la; Con cò mà đi ăn đêm|co ma di an dem; Cày đồng đang buổi ban trưa; Gió đưa cành trúc la đà; Hôm qua tát nước đầu đình; Khăn thương nhớ ai; Nhiễu điều phủ lấy giá gương; Tháp Mười đẹp nhất bông sen|muoi dep nhat bong sen; Thân em như hạt mưa sa; Thân em như tấm lụa đào; Trâu ơi ta bảo trâu này; Tập tầm vông; Đường vô xứ Nghệ quanh quanh|vo xu nghe quanh quanh; Đồng Đăng có phố Kỳ Lừa; Đứng bên ni đồng ngó bên tê đồng
R: Ai về Bình Định mà coi; Con kiến mà leo cành đa|kien ma leo canh da; Con mèo mà trèo cây cau|meo ma treo cay cau; Cái bống là cái bống bang; Cái cò đi đón cơn mưa; Cần Thơ gạo trắng nước trong; Gió đưa bụi chuối sau hè; Lạy trời mưa xuống; Thả đỉa ba ba; Xỉa cá mè; Ông giẳng ông giăng
D: Mười thương; Trèo lên cây bưởi hái hoa; Vè trái cây; Đêm qua ra đứng bờ ao
K: Vè nói ngược; Ông Ninh ông Nang

// vn_pop_016 (krillion_vn_dives.json)
# Kể tên một MC hoặc Biên tập viên truyền hình nổi tiếng của Việt Nam ~ Tính các người dẫn chương trình nổi tiếng trên VTV, HTV và các gameshow lớn
P: Lại Văn Sâm; MC Đại Nghĩa|dai nghia; Quyền Linh; Trường Giang; Trấn Thành
T: Diệp Chi; Khánh Vy; Ngô Kiến Huy; Tạ Bích Loan
S: BLV Quang Huy|quang huy; BLV Tạ Biên Cương|ta bien cuong; BTV Hoài Anh|hoai anh; BTV Hữu Bằng|huu bang; BTV Mai Ngọc|mai ngoc; BTV Ngọc Trinh|ngoc trinh; BTV Quang Minh|quang minh; BTV Thu Hà|thu ha; BTV Tuấn Dương|tuan duong; BTV Việt Hoàng|viet hoang; MC Anh Tuấn|anh tuan; MC Cát Tường|cat tuong; MC Diễm Quỳnh|diem quynh; MC Gil Lê|gil le; MC Nguyên Khang|nguyen khang; MC Phan Anh|phan anh; MC Sam; MC Thanh Bạch|thanh bach; MC Thành Trung|thanh trung; MC Thảo Vân|thao van; MC Ốc Thanh Vân|oc thanh van
R: BLV Quang Tùng|quang tung; MC Công Tố|cong to; MC Danh Tùng|danh tung; MC Hạnh Phúc|hanh phuc; MC Liêu Hà Trinh|lieu ha trinh; MC Long Vũ|long vu; MC Minh Trang|minh trang; MC Mỹ Lan|my lan; MC Phí Linh|phi linh; MC Thanh Thảo Hugo|thanh thao hugo; MC Thùy Minh|thuy minh; MC Trần Ngọc|tran ngoc; MC Tùng Leo|tung leo; MC Đức Bảo|duc bao
D: BTV Vân Anh; MC Minh Xù|minh xu; MC Quỳnh Hoa; MC Vũ Mạnh Cường
K: MC Hoa Thanh Tùng; MC Lưu Minh Vũ

// vn_spo_006 (krillion_vn_dives.json)
# Kể tên một Huấn luyện viên bóng đá nổi tiếng từng dẫn dắt Đội tuyển Việt Nam hoặc CLB V-League ~ Tính cả HLV nội và HLV ngoại từng làm việc tại bóng đá Việt Nam
P: Kim Sang-sik; Mai Đức Chung; Park Hang-seo|thay park; Philippe Troussier|troussier
T: Alfred Riedl|riedl; Henrique Calisto|calisto; Hoàng Anh Tuấn
S: Alexandre Polking (Mano Polking)|Alexandre Polking|Mano Polking|polking; Chu Đình Nghiêm; Kiatisuk Senamuang|kiatisuk; Lê Huỳnh Đức; Nguyễn Hữu Thắng; Nguyễn Đức Thắng; Phan Thanh Hùng; Toshiya Miura|miura; Velizar Popov|popov; Vũ Hồng Việt
R: Edson Tavares|tavares; Falko Götz; Gong Oh-kyun; Karl-Heinz Weigang|weigang; Lê Thụy Hải; Nguyễn Thành Công; Nguyễn Thành Vinh; Nguyễn Việt Thắng; Nguyễn Văn Sỹ; Phạm Minh Đức; Trương Việt Hoàng; Trần Minh Chiến; Trần Văn Phúc; Vương Tiến Dũng; Đinh Thế Nam
D: Bùi Đoàn Quang Huy; Colin Murphy; Dido; Hoàng Văn Phúc; Lê Quang Trãi; Lư Đình Tuấn
K: Christian Letard|letard; Hồ Thu

// vn_food_007 (krillion_vn_dives.json)
# Kể tên một thức uống đặc trưng hoặc phổ biến tại quán nước Việt Nam ~ Tính đồ uống không cồn và có cồn truyền thống/phổ biến tại Việt Nam
P: Cà phê sữa đá|ca phe sua|cafe sua da; Nước mía; Trà sữa; Trà đá
T: Bạc xỉu|bac siu; Cà phê muối|cafe muoi; Cà phê trứng|cafe trung
S: Bia hơi Hà Nội|bia hoi; Nước dừa|dua tuoi; Nước rau má|rau ma dau xanh; Nước sâm|sam bi dao|tra bi dao; Sinh tố bơ|sinh to; Sữa đậu nành; Trà chanh; Trà tắc|tra quat
R: Cà phê cốt dừa; Nước mơ ngâm|nuoc mo; Nước nha đam; Nước sấu đá|nuoc sau; Nước vối; Rượu cần; Rượu táo mèo; Soda chanh đường|chanh muoi; Sữa chua đánh đá; Trà sen Tây Hồ; Đá me
D: Nước hột é|hat e; Nước mủ trôm|mu trom; Nước sương sâm|suong sam; Rượu nếp cái hoa vàng; Sâm dứa sữa|sam dua; Trà hoa cúc Hải Phòng
K: Cà phê vợt|ca phe kho; Nước lá vằng|che vang

// vn_food_006 (krillion_vn_dives.json)
# Kể tên một loại mắm hoặc nước chấm đặc trưng trong ẩm thực Việt Nam ~ Tính cả mắm nguyên chất, mắm pha và các loại tương chấm truyền thống
P: Mắm nêm; Mắm tôm; Nước mắm|nuoc mam phu quoc|nuoc mam phan thiet; Tương ớt
T: Mắm cá linh; Mắm ruốc|mam ruoc hue; Tương Bần
S: Chao|dau phu len men; Muối ớt xanh; Mắm ba khía|ba khia; Mắm cá lóc; Mắm cá sặc; Mắm thái|mam thai chau doc; Mắm tép|mam tep chung thit; Nước tương (Xì dầu)|Nước tương|Xì dầu
R: Chẩm chéo; Muối kiến vàng; Mắm cá cơm; Mắm cá thu; Mắm cáy; Mắm còng|mam cong go cong; Mắm rươi; Mắm tôm chua|tom chua hue
D: Mắm bò hóc|prahok; Mắm cá rò; Mắm dưa gang; Mắm nhum|mam nhum my an; Tương Cự Đà; Tương Nam Đàn
K: Mắm rò Lăng Cô|mam ro; Nước mắm cà cuống|ca cuong

// vn_genz_013 (krillion_vn_dives.json)
# Kể tên một bản hit V-Pop kinh điển gắn liền với ký ức học sinh 9x–Gen Z Việt Nam ~ Tính các ca khúc nhạc trẻ Việt Nam nổi tiếng rộng rãi từ cuối thập niên 2000 đến nay
P: Cơn Mưa Ngang Qua; Em Của Ngày Hôm Qua; Lạc Trôi; Nơi Này Có Anh; See Tình
T: Giấc Mơ Thần Tiên; Phía Sau Một Cô Gái; Xe Đạp|xe dap thuy chi
S: Bùa Yêu; Bống Bống Bang Bang; Chiếc Khăn Gió Ấm; Em Dạo Này; Giả Vờ Yêu; Hoa Nở Không Màu|no khong mau; Hơn Cả Yêu; Khóc|khoc dong nhi; Không Cảm Xúc; Lạ Lùng; Lần Cuối; Nàng Thơ; Nơi Tình Yêu Bắt Đầu; Sau Tất Cả; Thà Rằng Như Thế; Vợ Người Ta; Để Mị Nói Cho Mà Nghe
R: Anh Không Đòi Quà; Anh Nhà Ở Đâu Thế; Bay Giữa Ngân Hà; Con Đường Mưa|duong mua; Có Em Chờ; Dấu Mưa; Ghen; Khúc Hát Mừng Sinh Nhật; Người Ấy; Ngắm Hoa Lệ Rơi; Nếu Em Còn Tồn Tại; Sau Lời Từ Khước; Trên Tình Bạn Dưới Tình Yêu; Trót Yêu; Vợ Tuyệt Vời Nhất
D: Bí Mật Của Hạnh Phúc; Chiều Hôm Ấy; Khi Người Lớn Cô Đơn; Mưa Trên Mái Tôn; Yêu Không Nghỉ Phép; Đáp Án Cuối Cùng
K: Cánh Hoa Vụt Mất; Dù Cho Mai Về Sau

// vn_life_006 (krillion_vn_dives.json)
# Kể tên một loại tiền giấy hoặc tiền xu từng lưu hành ở Việt Nam (từ năm 1975 đến nay) ~ Ghi mệnh giá cụ thể kèm đơn vị (đồng hoặc hào)
P: 10.000 đồng; 100.000 đồng|100k; 20.000 đồng; 200.000 đồng|200k; 50.000 đồng; 500.000 đồng|500k
T: 100 đồng|100d; 200 đồng|200d; 500 đồng|500d
S: 1.000 đồng; 2.000 đồng; 5.000 đồng
R: 1 đồng; 1.000 đồng tiền xu|xu 1000; 10 đồng; 10.000 đồng giấy cotton (tờ đỏ)|10.000 đồng giấy cotton|tờ đỏ|10k do|to 10 nghin do; 2 đồng; 2.000 đồng tiền xu|xu 2000; 20 đồng; 200 đồng tiền xu|xu 200; 5 đồng; 5.000 đồng tiền xu|xu 5000; 50 đồng; 500 đồng tiền xu|xu 500
D: 1 hào; 100.000 đồng giấy cotton|100k giay; 2 hào; 30 đồng; 5 hào; 50.000 đồng giấy cotton|50k giay
K: 5 xu; Tờ 100 đồng lưu niệm 65 năm Ngân hàng Nhà nước|100 dong luu niem

// vn_his_006 (krillion_vn_dives.json)
# Kể tên một quốc hiệu chính thức của Việt Nam qua các thời kỳ lịch sử ~ Tính từ thời Văn Lang đến Cộng hòa Xã hội Chủ nghĩa Việt Nam
P: Việt Nam|cong hoa xa hoi chu nghia viet nam; Văn Lang; Âu Lạc; Đại Việt
T: Vạn Xuân; Đại Cồ Việt; Đại Ngu
S: Việt Nam Dân chủ Cộng hòa|vndcch; Đại Nam
R: An Nam|an nam quoc; Nam Việt; Đại Việt Nam
D: Việt Nam Cộng hòa|vnch; Đế quốc Việt Nam
K: Tĩnh Hải quân

// vn_lang_006 (krillion_vn_dives.json)
# Kể tên một thể thơ phổ biến trong văn học Việt Nam ~ Tính cả thể thơ truyền thống dân tộc, thơ Đường luật và thơ hiện đại
P: Lục bát|tho luc bat; Thơ tự do|tu do; Thất ngôn bát cú Đường luật|that ngon bat cu; Thất ngôn tứ tuyệt|tu tuyet
T: Song thất lục bát; Thơ năm chữ (Ngũ ngôn)|Thơ năm chữ|Ngũ ngôn|tho 5 chu
S: Thơ bảy chữ|tho 7 chu; Thơ bốn chữ|tho 4 chu; Thơ sáu chữ|tho 6 chu; Thơ tám chữ|tho 8 chu
R: Hát nói (Ca trù)|Hát nói|Ca trù; Ngũ ngôn bát cú; Ngũ ngôn tứ tuyệt; Thơ lục bát biến thể; Thơ văn xuôi
D: Phú (Thể phú)|Phú; Thơ hai chữ / ba chữ|Thơ hai chữ|ba chữ|tho 3 chu; Thơ trường thiên; Thơ Đường luật thất ngôn xen lục ngôn|that ngon xen luc ngon; Vè
K: Thơ Haiku Việt hóa|haiku; Thơ bậc thang

// vn_lang_005 (krillion_vn_dives.json)
# Kể tên một từ láy tiếng Việt dùng để miêu tả tâm trạng, cảm xúc hoặc dáng vẻ con người ~ Phải là từ láy 2 tiếng chuẩn tiếng Việt (láy âm đầu, láy vần hoặc láy toàn bộ)
P: Buồn bã; Hồi hộp; Lo lắng; Vui vẻ
T: Bâng khuâng; Bồi hồi; Ngỡ ngàng; Thẫn thờ
S: Bối rối; Chăm chỉ; Dịu dàng; Giận dữ; Hớn hở; Lúng túng; Lười biếng; Mạnh mẽ; Ngại ngùng; Nhút nhát; Rụt rè; Tươi tắn; Tức tối; Xao xuyến
R: Bần thần; Bồn chồn; Chênh vênh; E ấp; Hả hê; Hậm hực; Khúc khích; Mơ màng; Ngẩn ngơ; Ngập ngừng; Nôn nao; Nức nở; Phấp phỏng; Rưng rưng; Sợ sệt; Sụt sùi; Thút thít; Thấp thỏm; Ấm ức
D: Bẽn lẽn; Chới với; Lững thững; Thất thểu; Tần ngần; Đăm chiêu
K: Khấp khởi; Ngậm ngùi

// vn_pop_008 (krillion_vn_dives.json)
# Kể tên một bài hát V-Pop đình đám từng đạt trăm triệu lượt xem hoặc thành 'hit quốc dân' (từ 2010 đến nay) ~ Tính các ca khúc nhạc trẻ Việt Nam phát hành từ 2010 đến nay
P: Em của ngày hôm qua; Lạc trôi; Nơi này có anh; See Tình; Sóng gió
T: Bống bống bang bang; Cắt đôi nỗi sầu; Mang tiền về cho mẹ; Một con vịt / Bắc Bling|Một con vịt|Bắc Bling
S: Bigcityboi; Bài này chill phết; Bùa yêu; Bạc phận; Chúng ta của hiện tại; Chạy ngay đi; Có chàng trai viết lên cây; Ghen; Hãy trao cho anh; Hơn cả yêu; Hồng nhan; Lối nhỏ; Người lạ ơi; Nàng thơ; Phía sau một cô gái; Tháng tư là lời nói dối của em; Tái sinh; Vợ người ta; Waiting For You; Ánh nắng của anh; Đi đu đưa đi; Đưa nhau đi trốn; Để Mị nói cho mà nghe
R: 2 Phút Hơn; Buồn của anh; Bánh mì không; Bước qua mùa cô đơn; Cơn mưa ngang qua; Lạ lùng; Ngày mai người ta lấy chồng; Thu cuối; Túy âm; Vũ trụ có anh
D: Chân ái; Kém duyên; Mặt mộc; Ngẫu hứng; Trú mưa; Tình đắng như ly cà phê; Đẩy xe bò
K: Lần cuối (Đi bên em xót xa người ơi)|Lần cuối|Đi bên em xót xa người ơi; Từng quen

// vn_nat_007 (krillion_vn_dives.json)
# Kể tên một loài hoa nổi tiếng gắn liền với các mùa hoa du lịch ở Việt Nam ~ Tính các loài hoa có mùa nở rộ nổi tiếng thu hút du khách tại Việt Nam
P: Hoa mai; Hoa phượng đỏ|hoa phuong|phuong do|phuong; Hoa sen; Hoa tam giác mạch (Hà Giang)|Hoa tam giác mạch|Hà Giang|tam giac mach|tam giac mach ha giang; Hoa đào
T: Hoa ban (Tây Bắc)|Hoa ban|Tây Bắc|ban tay bac; Hoa dã quỳ (Đà Lạt / Ba Vì)|Hoa dã quỳ|da quy|da lat|ba vi|da quy da lat ba vi; Hoa mận trắng (Mộc Châu)|Hoa mận trắng|Mộc Châu|hoa man|man trang moc chau|man trang; Hoa sữa (Hà Nội)|Hoa sữa|Hà Nội|sua ha noi
S: Hoa bằng lăng tím|bang lang|bang lang tim; Hoa giấy|giay; Hoa gạo (Hoa mộc miên)|Hoa gạo|Hoa mộc miên|moc mien|gao hoa moc mien; Hoa hướng dương (Nghệ An)|Hoa hướng dương|Nghệ An|huong duong|huong duong nghe an; Hoa kèn hồng (TP.HCM / Sóc Trăng)|Hoa kèn hồng|ken hong|soc trang|ken hong tp hcm soc trang; Hoa loa kèn (Tháng 4 Hà Nội)|Hoa loa kèn|Tháng 4 Hà Nội|loa ken|loa ken thang 4 ha noi
R: Hoa bưởi (Tháng 3 Hà Nội)|Hoa bưởi|Tháng 3 Hà Nội|buoi thang 3 ha noi|buoi; Hoa bất tử|bat tu; Hoa cà phê (Tây Nguyên)|Hoa cà phê|Tây Nguyên|ca phe tay nguyen|ca phe; Hoa lê trắng (Lào Cai / Tuyên Quang)|Hoa lê trắng|hoa le|lao cai|tuyen quang|le trang lao cai tuyen quang|le trang; Hoa lục bình|luc binh; Hoa mimosa|mimosa; Hoa mua tím|mua tim; Hoa muồng hoàng yến (Bò cạp nước)|Hoa muồng hoàng yến|Bò cạp nước|muong hoang yen|muong hoang yen bo cap nuoc; Hoa pơ lang|po lang; Hoa sim tím|sim tim; Hoa súng (Suối Yến / Miền Tây)|Hoa súng|suoi yen|mien tay|sung suoi yen mien tay|sung; Hoa xoan|xoan; Hoa điên điển|dien dien; Hoa đỗ quyên (Fansipan)|Hoa đỗ quyên|Fansipan|do quyen|do quyen fansipan
D: Hoa bàng vuông (Trường Sa)|Hoa bàng vuông|Trường Sa|bang vuong|bang vuong truong sa; Hoa ngũ sắc|ngu sac; Hoa sơn tra (Hoa táo mèo)|Hoa sơn tra|Hoa táo mèo|son tra hoa tao meo|son tra|tao meo; Hoa tớ dày (Mù Cang Chải)|Hoa tớ dày|Mù Cang Chải|to day|to day mu cang chai
K: Hoa chuông vàng|chuong vang; Hoa trẩu|trau

// vn_lit_005 (krillion_vn_dives.json)
# Kể tên một tác phẩm nổi tiếng của nhà văn Nguyễn Nhật Ánh ~ Tính truyện dài, truyện ngắn hoặc tập truyện đã xuất bản của Nguyễn Nhật Ánh
P: Cho tôi xin một vé đi tuổi thơ; Kính vạn hoa; Mắt biếc; Tôi thấy hoa vàng trên cỏ xanh
T: Có hai con mèo ngồi bên cửa sổ; Cô gái đến từ hôm qua; Tôi là Bêtô
S: Bàn có năm chỗ ngồi; Bảy bước tới mùa hè; Chúc một ngày tốt lành; Con chó nhỏ mang giỏ hoa hồng|cho nho mang gio hoa hong; Cây chuối non đi giày xanh|chuoi non di giay xanh; Còn chút gì để nhớ; Hạ đỏ; Làm bạn với bầu trời; Ngày xưa có một chuyện tình; Ngồi khóc trên cây; Trại hoa vàng
R: Buổi chiều cửa sổ; Bồ câu không đưa thư; Chuyện xứ Lang Biang|xu lang biang; Cảm ơn người lớn; Lá nằm trong lá; Những chàng trai xấu tính; Nữ sinh; Phòng trọ ba người; Quán gò đi lên; Thiên thần nhỏ của tôi; Đi qua hoa cúc; Đảo mộng mơ
D: Bong bóng lên trời; Chú bé rắc rối; Hoa hồng xứ khác|hong xu khac; Mùa hè không tên; Ra bờ suối ngắm hoa kèn hồng; Sương khói quê nhà; Trước vòng chung kết; Út Quyên và tôi
K: Những cô em gái; Tiệm sách của nàng

// vn_pop_010 (krillion_vn_dives.json)
# Kể tên một đạo diễn điện ảnh nổi tiếng của Việt Nam ~ Tính các đạo diễn phim chiếu rạp Việt Nam (trong nước và gốc Việt làm phim tại VN)
P: Lý Hải; Nguyễn Quang Dũng; Trấn Thành; Victor Vũ
T: Charlie Nguyễn; Phan Gia Nhật Linh; Trần Anh Hùng
S: Bùi Thạc Chuyên; Leon Lê; Lê Văn Kiệt; Ngô Thanh Vân; Vũ Ngọc Đãng; Đặng Nhật Minh
R: Bảo Nhân & Namcito|bao nhan|namcito; Hàm Trần; Lê Hoàng; Lưu Huỳnh; Nguyễn Hoàng Điệp; Nguyễn Võ Nghiêm Minh; Nhất Trung; Phan Đăng Di; Phi Tiến Sơn; Phạm Thiên Ân; Trần Hữu Tấn; Trần Thanh Huy; Đức Thịnh
D: Hải Ninh; Hồng Sến; Lê Bảo; Nguyễn Hữu Mười; Phạm Văn Khoa; Trương Minh Quý; Việt Linh
K: Aaron Toronto; Đào Bá Sơn

// vn_spo_005 (krillion_vn_dives.json)
# Kể tên một môn võ cổ truyền hoặc môn thể thao thế mạnh của Việt Nam tại SEA Games / ASIAD ~ Tính các môn võ thuật và môn thể thao Việt Nam thường xuyên giành huy chương vàng
P: Bóng đá; Bơi lội; Vovinam (Việt Võ Đạo)|Vovinam|Việt Võ Đạo; Điền kinh
T: Bắn súng; Cử tạ; Taekwondo; Võ cổ truyền Bình Định|vo binh dinh|vo co truyen
S: Billiards & Snooker|bida|billiards; Boxing (Quyền anh)|Boxing|Quyền anh; Bóng bàn; Bóng chuyền; Cầu lông; Cầu mây; Cờ tướng; Cờ vua; Judo; Karate; Pencak Silat|silat; Thể dục dụng cụ|tddc; Vật (Vật tự do / Vật cổ điển)|Vật|dau vat|vat tu do|vat co dien; Wushu; Xe đạp; Đá cầu; Đấu kiếm
R: Bắn cung; Canoeing; Jujitsu; Kickboxing; Kurash; Lặn (Finswimming)|Lặn|Finswimming; Muay Thái|muay; Rowing (Đua thuyền)|Rowing|Đua thuyền; Thể dục Aerobic|aerobic
D: Bóng ném bãi biển|bong nem; Khiêu vũ thể thao (Dancesport)|Khiêu vũ thể thao|Dancesport; Kun Khmer / Kun Bokator|Kun Khmer|Kun Bokator; Thể hình (Bodybuilding)|Thể hình|Bodybuilding
K: Cờ ốc (Ouk Chaktrang)|Cờ ốc|Ouk Chaktrang; Nhất Nam (Võ Nhất Nam)|Nhất Nam|Võ Nhất Nam

// vn_geo_021 (krillion_vn_dives.json)
# Kể tên một cảng biển lớn tại Việt Nam ~ Tính các cảng biển thương mại, cảng container, cảng nước sâu tại Việt Nam
P: Cảng Hải Phòng|hai phong; Cảng Sài Gòn (Cát Lái)|Cảng Sài Gòn|Cát Lái|sai gon cat lai|sai gon; Cảng Đà Nẵng (Tiên Sa)|Cảng Đà Nẵng|Tiên Sa|da nang tien sa|da nang
T: Cảng Cái Mép - Thị Vải|cai mep|cai mep thi vai; Cảng Lạch Huyện|lach huyen
S: Cảng Cam Ranh|cam ranh; Cảng Chân Mây (Huế)|Cảng Chân Mây|Huế|chan may|chan may hue; Cảng Cái Lân (Quảng Ninh)|Cảng Cái Lân|Quảng Ninh|cai lan|cai lan quang ninh; Cảng Cửa Lò|cua lo; Cảng Dung Quất|dung quat; Cảng Nghi Sơn (Thanh Hóa)|Cảng Nghi Sơn|Thanh Hóa|nghi son|nghi son thanh hoa; Cảng Nha Trang|nha trang; Cảng Quy Nhơn|quy nhon; Cảng Vũng Áng (Hà Tĩnh)|Cảng Vũng Áng|Hà Tĩnh|vung ang|vung ang ha tinh
R: Cảng An Thới (Phú Quốc)|Cảng An Thới|Phú Quốc|an thoi|an thoi phu quoc; Cảng Chu Lai|chu lai; Cảng Cần Thơ (Cái Cui)|Cảng Cần Thơ|Cái Cui|can tho cai cui|can tho; Cảng Hiệp Phước|hiep phuoc; Cảng Hòn La (Quảng Bình)|Cảng Hòn La|Quảng Bình|hon la|hon la quang binh; Cảng Kỳ Hà (Quảng Nam)|Cảng Kỳ Hà|Quảng Nam|ky ha|ky ha quang nam; Cảng Vân Phong|van phong; Cảng Vũng Rô|vung ro; Cảng Đình Vũ|dinh vu
D: Cảng Ba Ngòi|ba ngoi; Cảng Cà Ná|ca na; Cảng Cửa Việt (Quảng Trị)|Cảng Cửa Việt|Quảng Trị|cua viet|cua viet quang tri; Cảng Mỹ Thới (An Giang)|Cảng Mỹ Thới|An Giang|my thoi|my thoi an giang; Cảng Năm Căn|nam can
K: Cảng Diêm Điền|diem dien; Cảng Sa Kỳ|sa ky

// vn_cul_005 (krillion_vn_dives.json)
# Kể tên một loại hình nghệ thuật sân khấu hoặc diễn xướng dân gian truyền thống của Việt Nam ~ Tính cả hát dân ca, sân khấu cổ truyền và múa rối
P: Chèo|hat cheo; Cải lương; Múa rối nước|roi nuoc; Quan họ Bắc Ninh|hat quan ho; Tuồng (Hát bội)|Tuồng|Hát bội
T: Ca trù|hat a dao; Chầu văn (Hát văn)|Chầu văn|Hát văn; Hát Xẩm
S: Bài chòi|hat bai choi; Dân ca Ví, Giặm|vi giam; Hát Then; Hát Xoan; Hò Huế (Ca Huế)|Hò Huế|Ca Huế; Vọng cổ; Đờn ca tài tử
R: Hát Bả trạo|ba trao; Hát Ghẹo; Hát Trống quân|trong quan; Hát Đúm; Hò khoan Lệ Thủy|ho khoan; Lý Nam Bộ|hat ly; Múa sạp; Múa xòe Thái|xoe thai
D: Dù kê (người Khmer)|Dù kê|người Khmer|san khau du ke; Hát Lượn (người Tày)|Hát Lượn|người Tày; Hát Sli (người Nùng)|Hát Sli|người Nùng; Hát Sắc bùa|sac bua; Hát Ví phường vải|phuong vai; Múa rối cạn|roi can; Rô băm
K: Hát Dặm Quyển Sơn; Hát Soọng cô (người Sán Dìu)|Hát Soọng cô|người Sán Dìu|soong co

// vn_life_005 (krillion_vn_dives.json)
# Kể tên một điểm du lịch hoặc công trình biểu tượng nổi tiếng tại TP. Hồ Chí Minh hoặc Hà Nội ~ Tính các công trình kiến trúc, di tích, quảng trường, chợ, phố đi bộ cụ thể
P: Chợ Bến Thành|ben thanh; Dinh Độc Lập; Hồ Hoàn Kiếm (Tháp Rùa)|Hồ Hoàn Kiếm|Tháp Rùa|ho guom; Landmark 81|toa nha landmark 81; Lăng Chủ tịch Hồ Chí Minh|lang bac; Nhà thờ Đức Bà Sài Gòn|nha tho duc ba
T: Bitexco Financial Tower|bitexco; Bưu điện Trung tâm Sài Gòn|buu dien thanh pho; Phố đi bộ Nguyễn Huệ|nguyen hue; Văn Miếu - Quốc Tử Giám|van mieu
S: Bảo tàng Chứng tích Chiến tranh|chung tich chien tranh; Bến Nhà Rồng; Chợ Đồng Xuân|dong xuan; Công viên Văn hóa Đầm Sen; Cầu Thê Húc; Hoàng thành Thăng Long; Keangnam Landmark 72|keangnam|landmark 72; Khu du lịch Suối Tiên|suoi tien; Lotte Center Hà Nội|lotte center; Nhà hát Lớn Hà Nội|nha hat lon; Nhà hát Thành phố Hồ Chí Minh|nha hat thanh pho; Phố Tây Bùi Viện|bui vien; Phố Tạ Hiện; Thảo Cầm Viên Sài Gòn|thao cam vien
R: Bảo tàng Dân tộc học Việt Nam|dan toc hoc viet nam; Bảo tàng Mỹ thuật TP.HCM|my thuat tp hcm; Bến Bạch Đằng; Chợ Bình Tây (Chợ Lớn)|Chợ Bình Tây|Chợ Lớn|binh tay cho lon|binh tay; Chợ Hoa Hồ Thị Kỷ|ho thi ky|hoa ho thi ky; Cột cờ Hà Nội; Hồ Con Rùa; Ô Quan Chưởng; Đường sách Nguyễn Văn Bình|duong sach|sach nguyen van binh
D: Chung cư 42 Nguyễn Huệ|chung cu cafe; Chợ An Đông|an dong; Lăng Ông Bà Chiểu; Tháp Bút
K: Biệt điện / Dinh Thượng Thơ|Biệt điện|Dinh Thượng Thơ

// vn_his_005 (krillion_vn_dives.json)
# Kể tên một kinh đô hoặc cố đô trong lịch sử Việt Nam ~ Tính các kinh đô chính thức của các nhà nước và triều đại trên lãnh thổ Việt Nam
P: Hoa Lư|co do hoa lu; Phú Xuân (Huế)|Phú Xuân|Huế|co do hue; Thăng Long (Hà Nội)|Thăng Long|Hà Nội|dong do|dong kinh
T: Cổ Loa; Tây Đô (Thành nhà Hồ)|Tây Đô|Thành nhà Hồ
S: Mê Linh; Phong Châu|bach hac; Đại La
R: Hoàng Đế (Quy Nhơn / Đồ Bàn)|Hoàng Đế|do ban|quy nhon; Luy Lâu; Phượng Hoàng Trung Đô|vinh; Vạn An
D: Long Biên; Lũng Khê; Trà Kiệu (Simhapura)|Trà Kiệu|Simhapura; Tống Bình; Đồng Dương (Indrapura)|Đồng Dương|Indrapura
K: An Nam Đô hộ phủ (La Thành)|An Nam Đô hộ phủ|La Thành; Vạn Lại - Yên Trường|van lai|yen truong

// vn_lang_004 (krillion_vn_dives.json)
# Kể tên một từ địa phương miền Trung (Nghệ Tĩnh, Quảng Bình, Huế, Quảng Nam...) ~ Tính từ vựng đặc trưng của phương ngữ Bắc Trung Bộ hoặc Nam Trung Bộ
P: Mô (Đâu)|Mô|Đâu; Mần (Làm)|Mần|Làm; Răng (Sao)|Răng|Sao; Rứa (Thế)|Rứa|Thế; Tê (Kia)|Tê|Kia
T: Mạ (Mẹ)|Mạ; Mệ (Bà)|Mệ; Ni (Này)|Ni|Này; O (Cô)|O
S: Bây (Chúng mày)|Bây|Chúng mày; Bựa (Bữa / Hôm)|Bựa; Cho hay / Chi (Gì)|Cho hay / Chi|Cho hay|Chi; Choa (Tao / Chúng ta)|Choa|chung ta; Cấy (Cái)|Cấy|Cái; Hắn (Nó)|Hắn; Khu (Mông)|Khu|Mông; Mi (Mày)|Mi|Mày; Nỏ (Không)|Nỏ|Không; Tau (Tao)|Tau|Tao; Tui (Tôi)|Tui|Tôi
R: Biểu (Bảo)|Biểu|Bảo; Bổ (Ngã)|Bổ|Ngã; Chưởi (Chửi)|Chưởi|Chửi; Chộ (Thấy)|Chộ|Thấy; Cươi (Sân)|Cươi|Sân; Cụng (Cũng)|Cụng; Eng (Anh)|Eng|Anh; Lụt (Ngập lụt)|Lụt|Ngập lụt; Mắc cỡ (Xấu hổ)|Mắc cỡ|Xấu hổ; Mụ (Bà)|Mụ; Nựng (Cưng nựng)|Nựng|Cưng nựng; Tùm lum; Đàng (Đường)|Đàng|Đường; Đọi (Bát)|Đọi|Bát
D: Bứt (Hái / Nhổ)|Bứt; Chặt (Đông đúc / Chắc chắn)|Chặt|dong duc|chac chan; Gây gổ|ca khia; Khẽ; Mù u / Cà ná|Mù u|Cà ná; Nhè; Rù rì / Nói nhỏ|Rù rì|Nói nhỏ; Rạ|ca ro; Trốc cúi (Đầu gối)|Trốc cúi|Đầu gối; Đờn ông (Đàn ông)|Đờn ông|Đàn ông
K: Nác (Nước)|Nác|Nước; Trấy (Trái / Quả)|Trấy|trai

// vn_pop_007 (krillion_vn_dives.json)
# Kể tên một ca khúc nổi tiếng của cố nhạc sĩ Trịnh Công Sơn ~ Chỉ tính các sáng tác của nhạc sĩ Trịnh Công Sơn
P: Cát bụi; Diễm xưa; Hạ trắng; Nối vòng tay lớn
T: Biển nhớ; Em còn nhớ hay em đã quên; Mưa hồng
S: Còn tuổi nào cho em; Mỗi ngày tôi chọn một niềm vui; Một cõi đi về; Như cánh vạc bay; Nhớ mùa thu Hà Nội; Nắng thủy tinh; Ru em từng ngón xuân nồng; Tuổi đá buồn; Để gió cuốn đi; Ướt mi
R: Chiều một mình qua phố; Cuối cùng cho một tình yêu; Gia tài của mẹ; Lặng lẽ nơi này; Ngủ đi con (Ca dao mẹ)|Ngủ đi con|Ca dao mẹ; Phôi pha; Sóng về đâu; Tình nhớ; Tình xa; Đêm thấy ta là thác đổ; Ở trọ
D: Chiếc lá thu phai; Chờ nhìn quê hương sáng chói; Lời thiên thu gọi; Ru ta ngậm ngùi; Rừng xưa đã khép; Vết lăn trầm; Xin trả nợ người
K: Bốn mùa thay lá; Đoản khúc thu Hà Nội

// vn_nat_006 (krillion_vn_dives.json)
# Kể tên một loài cây gỗ quý hoặc cây biểu tượng gắn liền với làng quê và rừng Việt Nam ~ Tính các loài cây thân gỗ đặc trưng trong văn hóa, làng quê hoặc rừng tự nhiên Việt Nam
P: Cây bàng|bang; Cây dừa; Cây phượng (Phượng vĩ)|Cây phượng|Phượng vĩ|phuong phuong vi|phuong; Cây tre|tre viet nam; Cây đa
T: Cây gạo (Hoa gạo)|Cây gạo|Hoa gạo|moc mien|gao hoa gao; Cây sưa (Trắc thối)|Cây sưa|Trắc thối|go sua|sua trac thoi; Cây trầm hương (Dó bầu)|Cây trầm hương|Dó bầu|tram huong|tram huong do bau; Cây xà nu|xa nu
S: Cây bằng lăng|bang lang; Cây cau; Cây cẩm lai|cam lai; Cây gụ; Cây hoa sữa|hoa sua; Cây hương (Giáng hương)|Cây hương|Giáng hương|go huong|huong giang huong|huong; Cây lim|lim xanh; Cây pơ mu|po mu; Cây sến; Cây thông (Thông Đà Lạt)|Cây thông|Thông Đà Lạt|thong thong da lat|thong; Cây tràm|tram; Cây táu; Cây xà cừ|xa cu; Cây đinh|dinh; Cây đước|duoc
R: Cây bần; Cây bồ đề|bo de; Cây chò chỉ|cho chi; Cây dầu (Cây dầu rái)|Cây dầu|Cây dầu rái|dau cay dau rai|dau rai; Cây gõ đỏ|go do; Cây lộc vừng|loc vung; Cây mun; Cây muồng hoàng yến (Bò cạp nước)|Cây muồng hoàng yến|Bò cạp nước|muong hoang yen|muong hoang yen bo cap nuoc; Cây mắm (rừng ngập mặn)|Cây mắm|rừng ngập mặn|mam rung ngap man; Cây nghiến|nghien; Cây sao đen|sao den; Cây si; Cây trắc|trac; Cây xoan (Xoan đào)|Cây xoan|Xoan đào|xoan xoan dao|xoan
D: Cây bách xanh|bach xanh; Cây kơ nia|ko nia; Cây sa mộc|sa moc; Cây thông đỏ (Thông đỏ Lâm Đồng)|Cây thông đỏ|Thông đỏ Lâm Đồng|thong do|thong do thong do lam dong; Cây thủy tùng|thuy tung
K: Cây hoàng đàn|hoang dan; Cây thiết sam|thiet sam

// vn_pop_009 (krillion_vn_dives.json)
# Kể tên một diễn viên hoặc nghệ sĩ hài nổi tiếng của Việt Nam ~ Tính các diễn viên điện ảnh, truyền hình, sân khấu kịch, hài nổi tiếng
P: Hoài Linh; Trường Giang; Trấn Thành; Tự Long; Xuân Bắc
T: Lê Dương Bảo Lâm|duong lam; Lý Hải; Thu Trang; Thái Hòa
S: Chí Trung; Chí Tài; Công Lý; Hồng Vân; Hồng Đào; Kaity Nguyễn; Kiều Minh Tuấn; Lâm Vỹ Dạ; Ngô Thanh Vân; Ninh Dương Lan Ngọc|lan ngoc; Phương Anh Đào; Quang Thắng; Quốc Khánh; Thành Lộc; Tiến Luật; Tuấn Trần; Tăng Thanh Hà; Việt Hương; Vân Dung
R: BB Trần; Doãn Quốc Đam; Duy Hưng; Huỳnh Lập; Hồng Diễm; Hứa Vĩ Văn; Johnny Trí Nguyễn; Lương Mạnh Hải; Mạnh Trường; NSND Hoàng Dũng|hoang dung; NSND Lan Hương|lan huong; NSND Trung Anh|trung anh; Puka; Quốc Trường; Thanh Sơn; Việt Anh
D: Bảo Quốc; Chánh Tín; Kim Cương; Lê Công Tuấn Anh; Thương Tín; Trà Giang
K: Như Quỳnh (NSND)|Như Quỳnh|NSND|nsnd nhu quynh; Đơn Dương

// vn_spo_004 (krillion_vn_dives.json)
# Kể tên một sân vận động lớn tại Việt Nam ~ Tính các sân vận động bóng đá/điền kinh có tên riêng tại các tỉnh thành Việt Nam
P: Sân vận động Hàng Đẫy|hang day; Sân vận động Mỹ Đình|my dinh; Sân vận động Thống Nhất|thong nhat
T: Sân vận động Lạch Tray|lach tray; Sân vận động Pleiku|pleiku; Sân vận động Thiên Trường|thien truong
S: Sân vận động Chi Lăng|chi lang; Sân vận động Cần Thơ|san can tho|can tho; Sân vận động Gò Đậu|go dau; Sân vận động Hòa Xuân|hoa xuan|xuan; Sân vận động Quy Nhơn|quy nhon; Sân vận động Thanh Hóa; Sân vận động Vinh|san vinh|vinh; Sân vận động Việt Trì|viet tri
R: Sân vận động 19 tháng 8 (Nha Trang)|Sân vận động 19 tháng 8|Nha Trang|19 thang 8|san nha trang|19 thang 8 nha trang; Sân vận động Cao Lãnh|cao lanh; Sân vận động Cẩm Phả|cam pha; Sân vận động Hà Tĩnh|ha tinh; Sân vận động Long An|long an; Sân vận động Ninh Bình|ninh binh; Sân vận động Quân khu 7|quan khu 7; Sân vận động Tam Kỳ|tam ky; Sân vận động Tự Do (Huế)|Sân vận động Tự Do|Huế|tu do|tu do hue
D: Cột Cờ (Hà Nội)|Cột Cờ|Hà Nội|san cot co; Sân vận động Buôn Ma Thuột|buon ma thuot; Sân vận động Bà Rịa|ba ria; Sân vận động Bình Phước|binh phuoc; Sân vận động PVF (Hưng Yên)|Sân vận động PVF|Hưng Yên|san pvf|pvf hung yen; Sân vận động Phú Thọ (TP.HCM)|Sân vận động Phú Thọ|TP.HCM|phu tho tp hcm|phu tho; Sân vận động Rạch Giá|rach gia
K: Sân vận động Kon Tum|kon tum; Sân vận động Đà Lạt|da lat

// vn_life_004 (krillion_vn_dives.json)
# Kể tên một tờ báo, tạp chí hoặc kênh truyền hình nổi tiếng tại Việt Nam ~ Tính các cơ quan báo chí chính thống, báo điện tử và kênh truyền hình phổ biến
P: Dân Trí|bao dan tri; Thanh Niên|bao thanh nien; Tuổi Trẻ|bao tuoi tre; VTV1 (Đài Truyền hình Việt Nam)|VTV1|Đài Truyền hình Việt Nam|vtv3; VnExpress|bao vnexpress
T: Báo Nhân Dân|nhan dan; HTV7 / HTV9|HTV7|HTV9; Kênh 14 (Kenh14)|Kênh 14
S: Báo Công an Nhân dân|cong an nhan dan; Báo Mới; Báo Quân đội Nhân dân|quan doi nhan dan; CafeF; K+ (K Cộng)|K+|K Cộng|kplus; Lao Động|bao lao dong; Người Lao Động|bao nguoi lao dong; THVL (Truyền hình Vĩnh Long)|THVL|Truyền hình Vĩnh Long|thvl1; Tiền Phong|bao tien phong; VOV (Đài Tiếng nói Việt Nam)|VOV|Đài Tiếng nói Việt Nam; VTC News / Đài VTC|VTC News|Đài VTC; VietnamNet; Znews (Zing News)|Znews|Zing News
R: Báo Pháp luật TP.HCM (PLO)|Báo Pháp luật TP.HCM|PLO|phap luat; Bóng đá Plus (Báo Bóng Đá)|Bóng đá Plus|Báo Bóng Đá; GenK; Hoa Học Trò|bao hoa hoc tro|hoc tro; Hà Nội Mới; Mực Tím|bao muc tim; Soha; Sài Gòn Giải Phóng (SGGP)|Sài Gòn Giải Phóng|SGGP; Thiếu niên Tiền phong|nhi dong; Thể thao & Văn hóa
D: An ninh Thủ đô; Kinh tế Sài Gòn (Saigon Times)|Kinh tế Sài Gòn|Saigon Times; Nông nghiệp Việt Nam; Phụ nữ Việt Nam; Đầu tư (Báo Đầu tư)|Đầu tư|Báo Đầu tư
K: Báo Giác Ngộ|giac ngo; Tạp chí Tia Sáng|tia sang

// vn_his_004 (krillion_vn_dives.json)
# Kể tên một trận đánh hoặc chiến dịch lịch sử nổi tiếng của Việt Nam ~ Tính từ thời phong kiến đến các cuộc kháng chiến thế kỷ XX
P: Chiến dịch Hồ Chí Minh|giai phong mien nam 30 4; Chiến dịch Điện Biên Phủ|dien bien phu; Trận Bạch Đằng|bach dang 938|bach dang 1288; Trận Ngọc Hồi - Đống Đa|ngoc hoi dong da|dong da
T: Trận Chi Lăng - Xương Giang|chi lang|chi lang xuong giang; Trận Như Nguyệt|phong tuyen song nhu nguyet; Trận Rạch Gầm - Xoài Mút|rach gam xoai mut; Điện Biên Phủ trên không|ha noi 12 ngay dem
S: Chiến dịch Biên giới Thu - Đông 1950|chien dich bien gioi; Chiến dịch Việt Bắc Thu - Đông 1947|chien dich viet bac; Trận Chương Dương|chuong duong; Trận Hàm Tử|ham tu; Trận Thành cổ Quảng Trị 1972|thanh co quang tri|81 ngay dem quang tri; Trận Tây Kết|tay ket; Trận Tốt Động - Chúc Động|tot dong chuc dong; Tổng tiến công và nổi dậy Tết Mậu Thân 1968|tet mau than|mau than 1968
R: Chiến dịch Huế - Đà Nẵng 1975|hue da nang 1975; Chiến dịch Tây Nguyên 1975|buon ma thuot|tay nguyen 1975; Chiến dịch Đường 9 - Nam Lào|duong 9 nam lao|lam son 719; Trận Vân Đồn|van don; Trận Vạn Tường|van tuong; Trận Ấp Bắc|ap bac
D: Chiến dịch Hòa Bình 1951-1952|chien dich hoa binh; Trận Bình Lệ Nguyên|binh le nguyen; Trận Ung Châu|ung chau; Trận Xuân Lộc 1975|xuan loc; Trận Đông Bộ Đầu|dong bo dau; Trận Đầm Mực
K: Trận Bô Cô|bo co; Trận Đa Bang|da bang

// vn_spo_003 (krillion_vn_dives.json)
# Kể tên một vận động viên nổi tiếng của Việt Nam KHÔNG phải cầu thủ bóng đá ~ Tính các VĐV ở các môn khác (bơi, điền kinh, bắn súng, cầu lông, cờ vua, thể dục dụng cụ, cử tạ...)
P: Hoàng Xuân Vinh; Lê Quang Liêm; Nguyễn Thị Ánh Viên|anh vien; Nguyễn Tiến Minh|tien minh
T: Nguyễn Huy Hoàng (Bơi)|Nguyễn Huy Hoàng|Bơi; Nguyễn Thùy Linh (Cầu lông)|Nguyễn Thùy Linh|Cầu lông|thuy linh; Nguyễn Thị Oanh (Điền kinh)|Nguyễn Thị Oanh|Điền kinh; Trịnh Thu Vinh (Bắn súng)|Trịnh Thu Vinh|Bắn súng
S: Hoàng Anh Tuấn (Cử tạ)|Hoàng Anh Tuấn|Cử tạ; Lý Hoàng Nam (Quần vợt)|Lý Hoàng Nam|Quần vợt; Nguyễn Thị Thật (Xe đạp)|Nguyễn Thị Thật|Xe đạp; Phạm Phước Hưng (TDDC)|Phạm Phước Hưng|TDDC; Trần Hiếu Ngân (Taekwondo)|Trần Hiếu Ngân|Taekwondo; Trần Quyết Chiến (Billiards)|Trần Quyết Chiến|Billiards; Trần Thị Thanh Thúy (Bóng chuyền)|Trần Thị Thanh Thúy|Bóng chuyền|thanh thuy
R: Bùi Thị Thu Thảo (Nhảy xa)|Bùi Thị Thu Thảo|Nhảy xa; Dương Thúy Vi (Wushu)|Dương Thúy Vi|Wushu; Lê Văn Công (Cử tạ người khuyết tật)|Lê Văn Công|Cử tạ người khuyết tật; Nguyễn Thị Tâm (Boxing)|Nguyễn Thị Tâm|Boxing; Nguyễn Trường Sơn (Cờ vua)|Nguyễn Trường Sơn|Cờ vua|nguyen ngoc truong son
D: Lê Quốc Phong (Bắn cung)|Lê Quốc Phong|Bắn cung; Nguyễn Thị Lụa (Vật)|Nguyễn Thị Lụa|Vật; Nguyễn Tiến Trọng
K: Lại Lý Huynh (Cờ tướng)|Lại Lý Huynh|Cờ tướng

// vn_geo_017 (krillion_vn_dives.json)
# Kể tên một nhà máy thủy điện lớn tại Việt Nam ~ Tính các công trình thủy điện đang vận hành trên lãnh thổ Việt Nam
P: Thủy điện Hòa Bình|hoa binh|binh; Thủy điện Sơn La|son la; Thủy điện Trị An|tri an
T: Thủy điện Lai Châu|lai chau; Thủy điện Thác Bà|thac ba; Thủy điện Yaly (Ialy)|Thủy điện Yaly|Ialy|yaly|yaly ialy
S: Thủy điện Bản Vẽ|ban ve; Thủy điện Hàm Thuận - Đa Mi|ham thuan da mi|da mi; Thủy điện Sê San 3 / 4|Thủy điện Sê San 3|se san 3|se san 4|se san|se san 3 4; Thủy điện Thác Mơ|thac mo; Thủy điện Tuyên Quang (Na Hang)|Thủy điện Tuyên Quang|Na Hang|tuyen quang|tuyen quang na hang; Thủy điện Đa Nhim|da nhim
R: Thủy điện A Vương|a vuong; Thủy điện Buôn Kuốp|buon kuop; Thủy điện Bản Chát|ban chat; Thủy điện Huội Quảng|huoi quang; Thủy điện Rào Trăng|rao trang; Thủy điện Sông Ba Hạ|song ba ha; Thủy điện Sông Tranh 2|song tranh|song tranh 2; Thủy điện Trung Sơn|trung son; Thủy điện Đại Ninh|dai ninh; Thủy điện Đồng Nai 3 / 4|Thủy điện Đồng Nai 3|dong nai 3|dong nai 4|dong nai 3 4
D: Thủy điện Cần Đơn|can don; Thủy điện Hủa Na|hua na; Thủy điện Nậm Chiến|nam chien; Thủy điện Pleikrông|pleikrong; Thủy điện Srok Phu Miêng|srok phu mieng; Thủy điện Sông Bung 4|song bung 4; Thủy điện Đak Mi 4|dak mi 4
K: Thủy điện Cửa Đạt|cua dat; Thủy điện Vĩnh Sơn

// vn_biz_005 (krillion_vn_dives.json)
# Kể tên một hãng hàng không hoặc hãng xe khách / vận tải nổi tiếng tại Việt Nam ~ Tính các hãng hàng không, hãng xe khách liên tỉnh, hãng taxi phổ biến tại Việt Nam
P: Bamboo Airways|bamboo; Mai Linh|taxi mai linh; Phương Trang (FUTA Bus Lines)|Phương Trang|FUTA Bus Lines|futa; Vietjet Air; Vietnam Airlines
T: Vietravel Airlines|vietravel; Vinasun|taxi vinasun; Xanh SM
S: Hoàng Long; Kumho Samco|kumho; Pacific Airlines (Jetstar Pacific)|Pacific Airlines|Jetstar Pacific|jetstar; Sao Việt; Thành Bưởi; Đường sắt Việt Nam (VNR)|Đường sắt Việt Nam|VNR|sat viet nam vnr|sat viet nam
R: Hải Vân; Liên Hưng; Nhà xe Hoa Mai|hoa mai; Nhà xe Toàn Thắng|toan thang; Nhà xe Văn Minh|van minh; Taxi G7; Taxi Group; Tân Niên; VASCO
D: Lado Taxi|lado; Nhà xe An Anh; Nhà xe Cúc Tùng|cuc tung; Nhà xe Inter Bus Lines|inter bus; Nhà xe Minh Quốc|minh quoc; Sun PhuQuoc Airways; Vận tải Hoàng Anh / Xe đò Hoàng|Vận tải Hoàng Anh|Xe đò Hoàng|xe hoang
K: Air Mekong (đã ngừng bay)|Air Mekong|đã ngừng bay; Hải Âu Aviation (Thủy phi cơ)|Hải Âu Aviation|Thủy phi cơ|hai au

// vn_geo_018 (krillion_vn_dives.json)
# Kể tên một bán đảo, mũi đất hoặc đầm phá nổi tiếng tại Việt Nam ~ Tính các bán đảo, mũi biển, đầm, phá tự nhiên nổi tiếng
P: Bán đảo Sơn Trà|son tra; Mũi Cà Mau|dat mui; Mũi Né
T: Mũi Điện (Mũi Đại Lãnh)|Mũi Điện|Mũi Đại Lãnh|dai lanh; Mũi Đôi (Hòn Đầu)|Mũi Đôi|Hòn Đầu; Phá Tam Giang|tam giang
S: Bán đảo Cam Ranh|cam ranh; Bán đảo Linh Đàm|linh dam; Bán đảo Phương Mai|phuong mai|eo gio; Bán đảo Thanh Đa; Mũi Dinh; Mũi Kê Gà|ke ga; Đầm Cầu Hai; Đầm Lập An; Đầm Thị Nại; Đầm Vân Long; Đầm Ô Loan
R: Bán đảo Hòn Gốm|hon gom; Bán đảo Đầm Môn; Mũi Nghinh Phong|nghinh phong; Mũi Sa Vĩ (Trà Cổ)|Mũi Sa Vĩ|Trà Cổ|sa vi; Mũi Vũng Tàu; Mũi Yến; Đầm Chuồn; Đầm Nha Phu; Đầm Nại (Ninh Thuận)|Đầm Nại|Ninh Thuận; Đầm Thủy Triều
D: Mũi Ba Làng An|ba lang an; Mũi Vi Rồng; Đầm An Khê (Quảng Ngãi)|Đầm An Khê|Quảng Ngãi; Đầm Cù Mông
K: Mũi Ngọc (Móng Cái)|Mũi Ngọc|Móng Cái; Đầm Trà Ổ

// vn_pop_017 (krillion_vn_dives.json)
# Kể tên một giải thưởng lớn về nghệ thuật, âm nhạc, điện ảnh hoặc thể thao tại Việt Nam ~ Tính các giải thưởng thường niên hoặc định kỳ uy tín tại Việt Nam
P: Bông Sen Vàng (Liên hoan phim Việt Nam)|Bông Sen Vàng|Liên hoan phim Việt Nam; Cánh Diều Vàng|canh dieu; Làn Sóng Xanh; Quả bóng vàng Việt Nam|qua bong vang|bong vang viet nam
T: Giải Cống Hiến|cong hien; Giải Mai Vàng|mai vang; VTV Awards (Ấn tượng VTV)|VTV Awards|Ấn tượng VTV; WeChoice Awards|wechoice
S: Bài Hát Việt; Cúp Chiến Thắng (Thể thao)|Cúp Chiến Thắng|Thể thao; Giải Báo chí Quốc gia|bao chi quoc gia; Giải Sách Quốc gia|sach quoc gia; Giải thưởng Hồ Chí Minh; Giải thưởng Hội Nhà văn Việt Nam; Giải thưởng Nhà nước; Giải thưởng Nhân tài Đất Việt|nhan tai dat viet; Giải thưởng Sao Khuê (CNTT)|Giải thưởng Sao Khuê|CNTT|sao khue; Giải thưởng VinFuture|vinfuture; Ngôi Sao Xanh; Sao Mai Điểm Hẹn / Giải Sao Mai|Sao Mai Điểm Hẹn|Giải Sao Mai|sao mai; TikTok Awards Vietnam|tiktok awards; Zing Music Awards (ZMA)|Zing Music Awards|ZMA
R: Elle Style Awards Vietnam|elle style; Giải thưởng Bùi Xuân Phái - Vì tình yêu Hà Nội|giai bui xuan phai; Giải thưởng Dế Mèn (Thiếu nhi)|Giải thưởng Dế Mèn|Thiếu nhi|giai de men; Giải thưởng Gương mặt trẻ Việt Nam tiêu biểu|guong mat tre; Giải thưởng Kiến trúc Quốc gia; Giải thưởng Quả Cầu Vàng (KHCN Thanh niên)|Giải thưởng Quả Cầu Vàng|KHCN Thanh niên|qua cau vang; Giải thưởng Trần Hữu Trang (Cải lương)|Giải thưởng Trần Hữu Trang|Cải lương|tran huu trang; Giải thưởng Tạ Quang Bửu (Khoa học)|Giải thưởng Tạ Quang Bửu|Khoa học|ta quang buu
D: Giải thưởng Loa Thành|loa thanh; Giải thưởng Phan Châu Trinh; Giải thưởng Phạm Ngọc Thạch; L'Officiel / Male Icon Awards|L'Officiel|Male Icon Awards|male icon
K: Giải thưởng Kovalevskaia (Việt Nam)|Giải thưởng Kovalevskaia|Việt Nam|kovalevskaia

// vn_biz_009 (krillion_vn_dives.json)
# Kể tên một chuỗi cà phê, trà sữa hoặc nhà hàng/rạp chiếu phim phổ biến tại Việt Nam ~ Tính các chuỗi có nhiều chi nhánh trên khắp Việt Nam
P: CGV Cinemas; Highlands Coffee|highlands; Mixue; Phúc Long; The Coffee House
T: Cộng Cà Phê; Katinat; Lotte Cinema; Phê La
S: Aha Coffee; BHD Star; Beta Cinemas|beta; BobaPop; Cheese Coffee; Cinestar; Ding Tea; Dookki; Galaxy Cinema|galaxy; Gogi House|gogi; Gong Cha; Haidilao; Jollibee; KFC; Kafa Café|kafa; Kichi-Kichi; King BBQ; Koi Thé; Lotteria; Manwah; Passio; Pizza 4P's; Sói Biển / Rau Má Mix|Sói Biển|Rau Má Mix; TocoToco; Trung Nguyên Legend|trung nguyen
R: Chagee; Cơm Tấm Cali; Gà Rán Popeyes|popeyes; Lẩu Phan; Mây Lang Thang; Phở 24; Sumo Yakiniku|sumo bbq; Texas Chicken; Three O'Clock; iSushi; Đen Đá Coffee|den da
D: Bánh Mì PewPew / Bánh Mì Ơi|Bánh Mì PewPew|Bánh Mì Ơi; Cơm Niêu Sài Gòn; Sườn Mười
K: DCine; L'Usine

// vn_lang_003 (krillion_vn_dives.json)
# Kể tên một từ địa phương miền Nam (Nam Bộ) khác với cách gọi phổ biến ở miền Bắc ~ Tính danh từ, động từ, tính từ đặc trưng phương ngữ Nam Bộ
P: Ba / Tía (Bố)|Ba / Tía|Tía; Bông (Hoa)|Bông|Hoa; Chén (Bát)|Chén|Bát; Muỗng (Thìa)|Muỗng|Thìa; Má (Mẹ)|Má; Thơm / Khóm (Dứa)|Thơm / Khóm|Dứa|Thơm|Khóm
T: Bắp (Ngô)|Bắp|Ngô; Heo (Lợn)|Heo|Lợn; Mè (Vừng)|Mè|Vừng; Đậu phộng (Lạc)|Đậu phộng|Lạc
S: Bò bía / Gỏi cuốn|Bò bía|Gỏi cuốn; Bệnh (Ốm)|Bệnh; Cúp điện (Mất điện)|Cúp điện|Mất điện; Dép lào (Dép tông)|Dép lào|Dép tông; Dĩa (Đĩa)|Dĩa; Khổ qua; Kiếm (Tìm)|Kiếm|Tìm; Kẹt xe (Tắc đường)|Kẹt xe|Tắc đường; Ly (Cốc)|Ly|Cốc; Mập (Béo)|Mập|Béo; Mắc (Đắt)|Mắc|Đắt; Nón (Mũ)|Nón; Trái (Quả)|Trái|Quả; Vớ (Tất)|Vớ|Tất; Xài (Dùng)|Xài|Dùng; Ốm (Gầy)|Ốm|Gầy
R: Bông cải (Súp lơ)|Bông cải|Súp lơ; Củ sắn (Củ đậu)|Củ sắn|Củ đậu; Hành lá / Củ hành|Hành lá|Củ hành; Hột gà / Hột vịt (Trứng)|Hột gà / Hột vịt|Trứng|Hột gà|Hột vịt; Khoai mì (Sắn)|Khoai mì|Sắn; Lục bình (Bèo tây)|Lục bình|Bèo tây; Mùng (Màn)|Mùng|Màn; Mền (Chăn)|Mền|Chăn; Nệm (Đệm)|Nệm|Đệm; Quẹo (Rẽ)|Quẹo; Tô (Bát to)|Tô|Bát to; Xỉn (Say rượu)|Xỉn|Say rượu; Đậu bắp
D: Bông điên điển|dien dien; Bảnh bao / Xịn sò|Bảnh bao|Xịn sò|xap xi|soai; Cà rỡn (Đùa giỡn)|Cà rỡn|Đùa giỡn; Tả pí lù; Xà bần; Đặng (Được)|Đặng|Được
K: Cà chớn; Cà ràng (Bếp đất)|Cà ràng|Bếp đất

// vn_nat_003 (krillion_vn_dives.json)
# Kể tên một loài cá nước ngọt hoặc cá biển quen thuộc trong bữa cơm người Việt ~ Tính các loài cá hay dùng để kho, chiên, nấu canh, nướng trong ẩm thực Việt
P: Cá basa (Cá tra)|Cá basa|Cá tra; Cá chép; Cá lóc (Cá quả / Cá chuối)|Cá lóc|ca qua|ca chuoi; Cá nục; Cá rô phi; Cá thu
T: Cá bống|ca bong tuong|ca bong song tra; Cá diêu hồng; Cá kèo; Cá linh
S: Cá chim; Cá cơm; Cá hú; Cá hồi; Cá lăng; Cá mè; Cá mú (Cá song)|Cá mú|Cá song; Cá ngừ; Cá rô đồng; Cá trê; Cá trôi; Cá trắm|ca tram co|ca tram den; Cá tầm
R: Cá bạc má; Cá bớp; Cá chạch; Cá chẽm (Cá vược)|Cá chẽm|Cá vược; Cá chốt; Cá dứa; Cá hố; Cá mối; Cá saba; Cá sặc; Cá tai tượng; Cá thác lác; Cá trích; Cá đuối; Cá đối; Cá đổng
D: Cá bò da|ca bo; Cá bống mú; Cá ngần; Cá thòi lòi
K: Cá anh vũ; Cá dầm xanh

// vn_genz_031 (krillion_vn_dives.json)
# Kể tên một câu nói viral, meme bất hủ hoặc câu cửa miệng nổi tiếng trên mạng xã hội Việt Nam ~ Tính các câu thoại, meme hoặc khẩu ngữ từng lan truyền rộng rãi trên Facebook, TikTok, YouTube Việt Nam
P: Còn cái nịt|cai nit; Hết nước chấm; Toang rồi ông giáo ạ|toang; Ét ô ét (SOS)|Ét ô ét|SOS; Đúng nhận sai cãi; Ảo thật đấy
T: Hải quay xe; Trứng rán cần mỡ|bap can bo; Đã làm gì đâu, đã chạm vào đâu|da lam gi dau|da cham vao dau; Đỉnh nóc, kịch trần, bay phấp phới|dinh noc kich tran
S: Chấn động; Chị hiểu hông; Còn thở là còn gỡ|tho la con go; Gét gô (Let's go)|Gét gô|Let's go; Khó thế cũng nghĩ ra được; Kiếp nạn thứ 82; Làm gì mà căng; Mãi mận mãi keo; Mình thích thì mình làm thôi; Sít rịt (Secret)|Sít rịt|Secret; Tới công chuyện; Vượt mức pickleball; Đỉnh của chóp; Độc lạ Bình Dương; Ủa alo
R: Bật chế độ bay lên; Cơm nước gì chưa người đẹp; Em ăn cơm chưa; Gwenchana (Không sao đâu)|Gwenchana|Không sao đâu; Mọi sự ngu dốt đều phải trả giá bằng tiền mặt|tra gia bang tien mat; Nín, nín ngay|nin ngay; Quê là quê là quê chung mình quá nhiều|que la que; Thích thì chiều; Thôi đừng có bốc phét|boc phet; Thế giới này là của anh; Tâm bất biến giữa dòng đời vạn biến; Xu cà na; Ôi dồi ôi; Đi đường quyền
D: Ai rồi cũng khác; Bánh mì phải có pate; Bình tĩnh sống; Chằm Zn (Trầm cảm)|Chằm Zn|Trầm cảm; Lên luôn; Nhìn cái gì mà nhìn
K: Anh không ngại ra Hà Nội, anh chỉ cần có lý do thôi|anh khong ngai ra ha noi; Bên ngoài đổ nát, bên trong nhiều tiền

// vn_lit_003 (krillion_vn_dives.json)
# Kể tên một nhân vật văn học kinh điển của Việt Nam ~ Chỉ tính nhân vật hư cấu trong tác phẩm văn học viết (không tính truyền thuyết dân gian)
P: Chí Phèo; Chị Dậu|le thi dao; Lão Hạc; Thúy Kiều|kieu; Thị Nở
T: A Phủ; Cậu Vàng; Dế Mèn; Mị (Vợ chồng A Phủ)|Mị|Vợ chồng A Phủ; Xuân Tóc Đỏ
S: Bà cụ Tứ; Bá Kiến; Bé Thu (Chiếc lược ngà)|Bé Thu|Chiếc lược ngà; Hoạn Thư; Huấn Cao; Hà Lan (Mắt biếc)|Hà Lan|Mắt biếc; Kim Trọng; Sở Khanh; Thúy Vân; Tnú; Tràng (Vợ nhặt)|Tràng|Vợ nhặt|anh trang; Tú Bà; Từ Hải; Ông Hai (Làng)|Ông Hai|Làng
R: Dế Choắt; Kiều Nguyệt Nga; Liên (Hai đứa trẻ)|Liên|Hai đứa trẻ; Lục Vân Tiên; Mã Giám Sinh; Nghị Quế; Phùng (Chiếc thuyền ngoài xa)|Phùng|Chiếc thuyền ngoài xa; Phương Định; Trương Ba; Viên quản ngục; Vũ Nương
D: Bà Phó Đoan; Cụ cố Hồng; Hộ (Đời thừa)|Hộ; Nhĩ (Bến quê)|Nhĩ|Bến quê; Thứ (Sống mòn)|Thứ|Sống mòn; Việt (Những đứa con trong gia đình)|Việt|Những đứa con trong gia đình
K: Kiên (Nỗi buồn chiến tranh)|Kiên|Nỗi buồn chiến tranh; Mân (Mùa lạc)|Mân|Mùa lạc

// vn_his_016 (krillion_vn_dives.json)
# Kể tên một vị vua hoặc chúa thời nhà Lý hoặc nhà Trần ~ Chỉ tính các vị hoàng đế thuộc hai triều đại nhà Lý (1009–1225) và nhà Trần (1225–1400)
P: Lý Thái Tổ (Lý Công Uẩn)|Lý Thái Tổ|Lý Công Uẩn; Trần Nhân Tông|tran kham; Trần Thái Tông|tran canh
T: Lý Chiêu Hoàng|ly phat kim; Lý Nhân Tông; Lý Thánh Tông
S: Lý Thái Tông|ly phat ma; Trần Anh Tông|tran thuyen; Trần Minh Tông; Trần Thánh Tông|tran hoang
R: Lý Anh Tông; Lý Cao Tông; Lý Huệ Tông; Lý Thần Tông; Trần Duệ Tông; Trần Dụ Tông; Trần Hiến Tông; Trần Nghệ Tông
D: Trần Phế Đế; Trần Thiếu Đế; Trần Thuận Tông
K: Dương Nhật Lễ (nhà Trần)|Dương Nhật Lễ|nhà Trần; Lý Nguyên Hoàng (Lý Thẩm - phế đế)|Lý Nguyên Hoàng|Lý Thẩm - phế đế|ly tham

// vn_edu_003 (krillion_vn_dives.json)
# Kể tên một đồ vật quen thuộc có trong lớp học phổ thông tại Việt Nam ~ Tính các vật dụng, nội thất, đồ dùng học tập đặc trưng của phòng học Việt Nam
P: Bàn ghế học sinh|ban ghe; Bảng xanh / Bảng đen|Bảng xanh|Bảng đen; Khăn lau bảng (Giẻ lau bảng)|Khăn lau bảng|Giẻ lau bảng; Phấn viết bảng|phan
T: 5 điều Bác Hồ dạy|nam dieu bac ho day; Cây thước gỗ dài của giáo viên|thuoc go|thuoc met|thuoc go dai cua giao vien; Sổ đầu bài; Ảnh Bác Hồ
S: Bàn giáo viên; Bình nước uống chung|binh nuoc; Bảng nội quy lớp học|noi quy; Bục giảng; Cửa sổ chớp / Cửa kính|Cửa sổ chớp|Cửa kính|cua so; Khẩu hiệu 'Tiên học lễ, hậu học văn'|tien hoc le hau hoc van; Loa phát thanh lớp học; Quạt trần; Thùng rác / Chổi quét lớp|Thùng rác|Chổi quét lớp|choi; Thời khóa biểu; Tivi / Máy chiếu|Tivi|Máy chiếu; Đèn tuýp (Đèn huỳnh quang)|Đèn tuýp|Đèn huỳnh quang
R: Báo tường (dịp 20/11)|Báo tường|dip 20; Bản đồ Việt Nam|ban do; Bảng thi đua các tổ|bang thi dua; Bảng tuần hoàn hóa học|bang tuan hoan; Cờ thi đua (Cờ đỏ)|Cờ thi đua|Cờ đỏ; Hộp phấn Mic / Phấn không bụi|Hộp phấn Mic|Phấn không bụi|hop phan; Khăn trải bàn giáo viên|khan trai ban; Lọ hoa trên bàn giáo viên|lo hoa; Rèm cửa sổ; Sổ điểm / Sổ gọi tên|Sổ điểm|Sổ gọi tên; Tủ đựng đồ / Hộc bàn|Tủ đựng đồ|Hộc bàn; Đồng hồ treo tường
D: Cây chổi lông gà|choi long ga; Cây lau nhà / Xô nước|Cây lau nhà|Xô nước|lau nha xo nuoc|lau nha; Kệ để giày dép; Thước đo độ / Compa gỗ lớn|Thước đo độ|Compa gỗ lớn|compa go
K: Cái kẻng / Chuông báo giờ|Cái kẻng|Chuông báo giờ; Đèn chiếu overhead (máy chiếu hắt cũ)|Đèn chiếu overhead|máy chiếu hắt cũ|may chieu hat

// vn_genz_014 (krillion_vn_dives.json)
# Kể tên một trang web, mạng xã hội hoặc nền tảng giải trí trực tuyến gắn bó với giới trẻ Việt Nam ~ Tính cả các nền tảng đang phổ biến lẫn huyền thoại một thời (từ 9x đến Gen Z)
P: Facebook; Instagram; TikTok; YouTube; Zalo
T: Threads; Yahoo! Messenger|yahoo; Zing MP3
S: Discord; Kênh14; Netflix; NhacCuaTui; Pinterest; Reddit; Shopee; SoundCloud; Spotify; Telegram; X (Twitter)|X|Twitter; Zing Me
R: Bigo Live; Garena; HaiVL; NetTruyen; Nimo TV; Spiderum; Tinh tế|tinhte; Twitch; Viber; Wattpad; Yahoo! 360°; vOzForums
D: GameK; Gapo; MangaToon; Ola|ola chat; TruyệnFull; iTV|kenh itv
K: Lotus|mang xa hoi lotus; VTC Game (Audition)|VTC Game|Audition

// vn_food_003 (krillion_vn_dives.json)
# Kể tên một món nước dạng sợi (phở, mì, hủ tiếu, bánh canh...) của Việt Nam — KHÔNG tính các món bún ~ Không chấp nhận các món có chữ 'bún' trong tên
P: Hủ tiếu Nam Vang|hu tieu; Mì Quảng; Phở bò|pho chin; Phở gà
T: Bánh đa cua|banh da cua hai phong; Cao lầu|cao lau hoi an; Phở khô Gia Lai|pho hai to
S: Bánh canh Trảng Bàng; Bánh canh chả cá; Bánh canh cua|banh canh; Hủ tiếu Mỹ Tho; Hủ tiếu Sa Đéc; Hủ tiếu gõ; Miến gà; Miến lươn|mien luon nghe an; Mì hoành thánh|mi van than; Mì vịt tiềm; Phở cuốn
R: Bánh canh bột lọc; Bánh canh cá lóc; Bánh canh ghẹ; Bánh canh hẹ|banh canh he phu yen; Hủ tiếu bò kho; Hủ tiếu mực; Miến ngan; Mì xào giòn; Phở chua Lạng Sơn|pho chua; Phở vịt quay|pho vit quay cao bang
D: Bánh canh ruột vịt; Bánh phở chiên phồng; Miến cua bể; Mì quảng ếch
K: Mì kẻm; Phở sắn Quế Sơn

// vn_cul_003 (krillion_vn_dives.json)
# Kể tên một làng nghề thủ công truyền thống nổi tiếng của Việt Nam ~ Tính tên làng nghề kèm hoặc không kèm sản phẩm đặc trưng
P: Làng gốm Bát Tràng|bat trang|gom bat trang; Làng lụa Vạn Phúc|van phuc|lua van phuc; Làng tranh Đông Hồ|dong ho|tranh dong ho
T: Làng gốm Bàu Trúc|bau truc|gom bau truc; Làng nón Chuông|non chuong|lang chuong; Làng đá mỹ nghệ Non Nước|non nuoc|da non nuoc|da my nghe non nuoc
S: Làng chiếu Nga Sơn|nga son|chieu nga son; Làng chiếu Định Yên|dinh yen|chieu dinh yen; Làng gốm Chu Đậu|chu dau|gom chu dau; Làng gốm Thanh Hà|gom thanh ha; Làng hương Quảng Phú Cầu|quang phu cau|huong quang phu cau; Làng hương Thủy Xuân|thuy xuan|lang huong hue|huong thuy xuan; Làng mộc Kim Bồng|kim bong|moc kim bong; Làng mộc Đồng Kỵ|dong ky|moc dong ky; Làng đúc đồng Đại Bái|dai bai|duc dong dai bai
R: Làng gốm Phù Lãng|phu lang|gom phu lang; Làng gốm Thổ Hà|tho ha|gom tho ha; Làng hoa giấy Thanh Tiên|thanh tien|hoa giay thanh tien; Làng nón Tây Hồ (Huế)|Làng nón Tây Hồ|Huế|non bai tho|non tay ho hue|non tay ho; Làng rèn Đa Sỹ|da sy|ren da sy; Làng sơn mài Hạ Thái|ha thai|son mai ha thai; Làng sơn mài Tương Bình Hiệp|tuong binh hiep|son mai tuong binh hiep; Làng thêu Quất Động|quat dong|theu quat dong; Làng tranh Hàng Trống|hang trong|tranh hang trong; Làng đan lát Phú Vinh|phu vinh|may tre dan phu vinh|dan lat phu vinh
D: Làng chạm bạc Đồng Xâm|dong xam|cham bac dong xam; Làng dệt thổ cẩm Mỹ Nghiệp|my nghiep|det tho cam my nghiep; Làng giấy dó Yên Thái|yen thai|giay do|giay do yen thai; Làng lụa Mã Châu|ma chau|lua ma chau; Làng lụa Nha Xá|lua nha xa; Làng trống Đọi Tam|doi tam|trong doi tam; Làng tò he Xuân La|xuan la|to he|to he xuan la; Làng đúc đồng Ngũ Xã|ngu xa|duc dong ngu xa
K: Làng khảm trai Chuyên Mỹ|chuyen my|kham trai chuyen my; Làng tranh Làng Sình|lang sinh|tranh lang sinh

// vn_nat_005 (krillion_vn_dives.json)
# Kể tên một ngọn thác nổi tiếng tại Việt Nam ~ Tính các thác nước tự nhiên nổi tiếng ở miền Bắc, miền Trung, Tây Nguyên và miền Nam
P: Thác Bản Giốc|ban gioc; Thác Dambri|dambri; Thác Datanla|datanla; Thác Pongour|pongour
T: Thác Bạc (Sa Pa)|Thác Bạc|Sa Pa|bac sa pa; Thác Dray Nur|dray nur; Thác Prenn|prenn
S: Thác Cam Ly|cam ly; Thác Dray Sáp|dray sap; Thác Dải Yếm (Mộc Châu)|Thác Dải Yếm|Mộc Châu|dai yem|dai yem moc chau; Thác Gia Long|gia long; Thác Giang Điền|giang dien; Thác Voi (Lâm Đồng)|Thác Voi|Lâm Đồng|voi lam dong; Thác Đỗ Quyên (Bạch Mã)|Thác Đỗ Quyên|Bạch Mã|do quyen|do quyen bach ma
R: Thác Ba Tầng|ba tang; Thác K50 (Hang Én Gia Lai)|Thác K50|Hang Én Gia Lai|k50 hang en gia lai; Thác Mu (Hòa Bình)|Thác Mu|Hòa Bình|mu hoa binh; Thác Mây (Thanh Hóa)|Thác Mây|Thanh Hóa|may thanh hoa; Thác Mơ (Na Hang / Bình Phước)|Thác Mơ|na hang|binh phuoc|mo na hang binh phuoc; Thác Pa Sỹ (Măng Đen)|Thác Pa Sỹ|Măng Đen|pa sy|pa sy mang den; Thác Thủy Tiên (Đắk Lắk)|Thác Thủy Tiên|Đắk Lắk|thuy tien dak lak|thuy tien; Thác Tác Tình (Lai Châu)|Thác Tác Tình|Lai Châu|tac tinh|tac tinh lai chau; Thác Yang Bay|yang bay; Thác Đầu Đẳng (Ba Bể)|Thác Đầu Đẳng|Ba Bể|dau dang|dau dang ba be
D: Thác Háng Tề Chơ|hang te cho; Thác Lưu Ly|luu ly; Thác Mai (Đồng Nai)|Thác Mai|Đồng Nai|mai dong nai; Thác Phú Cường (Gia Lai)|Thác Phú Cường|Gia Lai|phu cuong|phu cuong gia lai; Thác Trắng (Quảng Ngãi)|Thác Trắng|Quảng Ngãi|trang quang ngai|trang
K: Thác Phi Liêng|phi lieng

// vn_pop_015 (krillion_vn_dives.json)
# Kể tên một Hoa hậu nổi tiếng của Việt Nam ~ Tính các người đẹp từng đăng quang Hoa hậu Việt Nam, Hoa hậu Hoàn vũ VN, Miss World VN, Miss Grand VN...
P: H'Hen Niê; Mai Phương Thúy; Nguyễn Thúc Thùy Tiên|thuy tien; Phạm Hương; Đỗ Mỹ Linh
T: Huỳnh Thị Thanh Thủy|thanh thuy; Lương Thùy Linh; Nguyễn Cao Kỳ Duyên|ky duyen; Đỗ Thị Hà
S: Bùi Quỳnh Hoa|quynh hoa; Bùi Xuân Hạnh|xuan hanh; Huỳnh Nguyễn Mai Phương|mai phuong; Huỳnh Trần Ý Nhi|y nhi; Hà Kiều Anh; Lê Hoàng Phương; Lê Nguyễn Bảo Ngọc|bao ngoc; Nguyễn Phương Khánh|phuong khanh; Nguyễn Thị Huyền; Nguyễn Thị Ngọc Châu|ngoc chau; Nguyễn Trần Khánh Vân|khanh van; Trần Thị Hương Giang|huong giang; Trần Tiểu Vy|tieu vy; Đoàn Thiên Ân|thien an; Đặng Thu Thảo|thu thao; Đặng Thị Ngọc Hân|ngoc han
R: Bùi Bích Phương; Diễm Hương; Nguyễn Diệu Hoa; Nguyễn Thiên Nga; Nguyễn Thu Thủy; Nguyễn Thùy Lâm|thuy lam; Nguyễn Thị Ngọc Khánh; Phan Thu Ngân; Phạm Thị Mai Phương; Trần Thị Thùy Dung|thuy dung; Võ Hoàng Yến (Á hậu)|Võ Hoàng Yến|Á hậu; Võ Lê Quế Anh|que anh
D: Nguyễn Thị Loan; Ngô Phương Lan; Trương Hồ Phương Nga
K: Lý Thu Thảo; Nguyễn Thu Mây

// vn_biz_007 (krillion_vn_dives.json)
# Kể tên một nông sản, thủy sản hoặc mặt hàng xuất khẩu chủ lực hàng đầu của Việt Nam ~ Tính các nhóm hàng xuất khẩu tỷ đô nổi tiếng của Việt Nam trên thị trường thế giới
P: Cà phê|ca phe robusta; Gạo|lua gao; Hạt tiêu (Hồ tiêu)|Hạt tiêu|Hồ tiêu; Hạt điều; Tôm (Tôm sú / Tôm thẻ)|Tôm|tom su|tom the
T: Cá tra (Cá basa)|Cá tra|Cá basa; Sầu riêng; Thanh long
S: Cao su; Chuối; Chè (Trà)|Chè; Dầu thô; Dệt may (Quần áo)|Dệt may|Quần áo; Giày dép (Da giày)|Giày dép|Da giày; Gỗ và sản phẩm gỗ|do go; Máy tính và sản phẩm điện tử|may tinh|dien tu; Sắt thép|thep; Xoài; Điện thoại và linh kiện|dien thoai|linh kien dien tu
R: Chanh leo (Chanh dây)|Chanh leo|Chanh dây; Cá ngừ; Dừa (Nước dừa / Cơm dừa)|Dừa|nuoc dua|com dua; Gốm sứ; Hoa hồi; Mây tre đan (Thủ công mỹ nghệ)|Mây tre đan|Thủ công mỹ nghệ; Mật ong; Mực và bạch tuộc; Nhãn; Quế; Sắn (Khoai mì) và tinh bột sắn|tinh bot san; Than đá; Vải thiều
D: Dây điện và dây cáp điện|day cap dien; Hạt mắc ca; Nghêu (Ngao)|Nghêu|Ngao; Phân bón; Xi măng
K: Bột cá; Nhựa thông (Tùng hương)|Nhựa thông|Tùng hương

// vn_genz_006 (krillion_vn_dives.json)
# Kể tên một bộ manga, manhwa hoặc manhua hành động / võ thuật / đấu trí nổi tiếng với độc giả Gen Z Việt Nam ~ Tính các tác phẩm hành động, võ thuật, hệ thống, murim hoặc tâm lý giật gân
P: Attack on Titan|dai chien titan; Chainsaw Man|nguoi cua; Jujutsu Kaisen|chu thuat hoi chien; One-Punch Man; Solo Leveling|toi thang cap mot minh
T: Baki|baki the grappler; Berserk; JoJo's Bizarre Adventure|jojo
S: Dandadan; Kengan Ashura; Kingdom|vuong gia thien ha; Lookism; Mob Psycho 100; Record of Ragnarok|dai chien nhan than; Sakamoto Days; Tower of God|toa thap cua chua; Toàn Trí Độc Giả|omniscient reader; Vagabond|lang khach; Vinland Saga; Wind Breaker
R: Bastard; Bắc Kiếm Giang Hồ|legend of the northern blade; Dorohedoro; Eleceed; Fire Punch; Hoa Sơn Tái Khởi|return of the mount hua sect|son tai khoi; Hỏa Phụng Liêu Nguyên; Nano Machine|co may nano; Phong Thần Ký; Sweet Home; The Boxer; The Breaker
D: Doom Breaker|reincarnation of the suicidal battle god; Inuyashiki; Kengan Omega; Pigpen; Sun-Ken Rock; Sát Đạo Hành Giả; Tây Du|tay hanh ky
K: Võ Thần|vo than phuong hoang; Đại Quân Phiệt

// vn_life_014 (krillion_vn_dives.json)
# Kể tên một ứng dụng di động hoặc nền tảng số phổ biến hàng đầu tại Việt Nam ~ Tính các app/nền tảng dùng hằng ngày (nhắn tin, thanh toán, gọi xe, mua sắm, dịch vụ công, giải trí)
P: Facebook; Grab; MoMo; Shopee; TikTok; Zalo
T: Be|be app; Lazada; VNeID; Xanh SM
S: Chợ Tốt; Cốc Cốc; FPT Play; Instagram; Locket; Messenger; ShopeeFood; ShopeePay; Telegram; Threads; Tiki; VNPay; VTVgo; VieON; Viettel Money; YouTube; ZaloPay; Zing MP3
R: Ahamove; BusMap; Cake by VPBank|cake; Foody; Lalamove; MyViettel; NhacCuaTui; Traveloka; VETC / ePass|VETC|ePass; Vexere; VssID (Bảo hiểm xã hội)|VssID|Bảo hiểm xã hội; eTax Mobile|etax
D: Kienlong / Finhay|Kienlong|Finhay; MISA MoneyKeeper (Sổ Thu Chi)|MISA MoneyKeeper|Sổ Thu Chi|so thu chi misa; MyVNPT; Timo; VNPT Money
K: Baomoi (Báo Mới)|Baomoi; Laban Key

// vn_geo_020 (krillion_vn_dives.json)
# Kể tên một tuyến đường, phố lớn nổi tiếng tại Hà Nội (KHÔNG tính phố bắt đầu bằng chữ 'Hàng') ~ Không chấp nhận các phố 36 phố phường bắt đầu bằng chữ 'Hàng'
P: Phố Tràng Tiền; Phố Tạ Hiện; Đường Giải Phóng|giai phong; Đường Nguyễn Trãi|nguyen trai; Đường Phan Đình Phùng|phan dinh phung
T: Phố Huế; Đường Kim Mã|kim ma; Đường Láng|lang; Đường Thanh Niên|thanh nien
S: Phố Bà Triệu; Phố Hai Bà Trưng; Phố Lý Thường Kiệt; Phố Trần Hưng Đạo; Đường Cầu Giấy|cau giay; Đường Hoàng Diệu|hoang dieu; Đường Lê Văn Lương|le van luong; Đường Nguyễn Chí Thanh|nguyen chi thanh; Đường Phạm Hùng|pham hung; Đường Trần Duy Hưng|tran duy hung; Đường Xuân Thủy|xuan thuy; Đường Đinh Tiên Hoàng|dinh tien hoang; Đường Điện Biên Phủ|dien bien phu
R: Phố Lý Quốc Sư; Phố Lương Ngọc Quyến; Phố Mã Mây; Phố Nhà Thờ; Phố Phùng Hưng; Phố Quán Thánh; Phố Thụy Khuê; Phố Tống Duy Tân; Đường Chùa Bộc; Đường Khâm Thiên|kham thien; Đường Minh Khai|minh khai; Đường Thái Hà|thai ha; Đường Võ Chí Công|vo chi cong; Đường Xã Đàn|xa dan; Đường Đại Cồ Việt|dai co viet
D: Phố Cửa Bắc; Phố Yết Kiêu
K: Phố Cảm Hội; Phố Nguyễn Xí

// vn_pop_005 (krillion_vn_dives.json)
# Kể tên một nhạc sĩ Việt Nam nổi tiếng (nhạc đỏ, tiền chiến, nhạc Trịnh, trữ tình hoặc V-Pop) ~ Tính các tác giả sáng tác ca khúc nổi tiếng tại Việt Nam
P: Phạm Tuyên; Trịnh Công Sơn; Văn Cao
T: Lam Phương; Phú Quang; Phạm Duy; Trần Tiến
S: Dương Thụ; Hoàng Hiệp; Huy Tuấn; Hứa Kim Tuyền; Khắc Hưng; Nguyễn Hải Phong; Nguyễn Văn Chung; Nguyễn Ánh 9; Ngô Thụy Miên; Phan Huỳnh Điểu; Phan Mạnh Quỳnh; Phó Đức Phương; Thanh Tùng; Tiên Cookie; Trần Lập; Vũ Thành An; Đức Huy
R: An Thuyên; Châu Kỳ; Châu Đăng Khoa; Hoàng Vân; Lưu Hữu Phước; Minh Kỳ; Quốc Trung; Trúc Phương; Trầm Tử Thiêng; Từ Công Phụng; Võ Thiện Thanh; Đỗ Nhuận; Đức Trí
D: Bảo Chấn; Dương Cầm; Giáng Son; Lê Minh Sơn; Mew Amazing|le duc hung; Nguyễn Trọng Tạo; Ngọc Châu; Đoàn Chuẩn
K: Cung Tiến; Y Vân

// vn_genz_030 (krillion_vn_dives.json)
# Kể tên một nhân vật nổi tiếng trong phim điện ảnh, phim truyền hình hoặc Táo Quân Việt Nam ~ Tính các nhân vật hư cấu để lại dấu ấn đậm nét với khán giả Việt Nam
P: Bé An (Đất Phương Nam)|Bé An|Đất Phương Nam; Bắc Đẩu (Cô Đẩu)|Bắc Đẩu|Cô Đẩu; Chị Nguyệt (Thảo Mai)|Chị Nguyệt|Thảo Mai|nguyet thao mai; Nam Tào; Ngọc Hoàng (Táo Quân)|Ngọc Hoàng|Táo Quân; Ông Sơn (Về Nhà Đi Con)|Ông Sơn|Về Nhà Đi Con|bo son
T: Ba Sang (Bố Già)|Ba Sang|Bố Già; Hà Lan (Mắt Biếc)|Hà Lan|Mắt Biếc; Ông trùm Phan Quân|phan quan|nguoi phan xu
S: Bà Phương (Sống Chung Với Mẹ Chồng)|Bà Phương|Sống Chung Với Mẹ Chồng; Chí Phèo (Làng Vũ Đại Ngày Ấy)|Chí Phèo|Làng Vũ Đại Ngày Ấy|vu dai ngay ay; Chị Dậu (Tắt Đèn)|Chị Dậu|Tắt Đèn; Chị Mười Ba|chi 13; Hai Phượng; Hạnh (Kính Vạn Hoa)|Hạnh|Kính Vạn Hoa; Lão Hạc; Mai (Phim Mai)|Mai|Phim Mai|mai tran thanh; Táo Giao Thông; Táo Kinh Tế; Táo Y Tế
R: Bà Nữ (Nhà Bà Nữ)|Bà Nữ; Bác Ba Phi; Bảo Nam (Bỗng Dưng Muốn Khóc)|Bảo Nam|Bỗng Dưng Muốn Khóc; Chị Hội (Để Mai Tính)|Chị Hội|Để Mai Tính; Cảnh Soái Ca (Quỳnh Búp Bê)|Cảnh Soái Ca|Quỳnh Búp Bê; Huyền Diệu (Cô Gái Xấu Xí)|Huyền Diệu|Cô Gái Xấu Xí; Thiều (Tôi Thấy Hoa Vàng Trên Cỏ Xanh)|Thiều|Tôi Thấy Hoa Vàng Trên Cỏ Xanh; Tèo Em
D: Kiều Nhung (Phía Trước Là Bầu Trời)|Kiều Nhung|Phía Trước Là Bầu Trời; Mây (Hương Vị Tình Thân / Nam)|Mây|phuong nam|huong vi tinh than; Ông Hai Cũ (Biệt Động Sài Gòn)|Ông Hai Cũ|Biệt Động Sài Gòn|tu chung|ngoc mai; Đức Anh (Mình Yêu Nhau Bình Yên Thôi)|Đức Anh|Mình Yêu Nhau Bình Yên Thôi

// vn_spo_002 (krillion_vn_dives.json)
# Kể tên một câu lạc bộ bóng đá từng thi đấu tại giải V-League ~ Tính cả các CLB đang thi đấu và các CLB cũ trong lịch sử V-League
P: Công an Hà Nội (CAHN)|Công an Hà Nội|CAHN; Hoàng Anh Gia Lai (HAGL)|Hoàng Anh Gia Lai|HAGL; Hà Nội FC|clb ha noi|ha noi t t; Thể Công - Viettel|viettel|the cong
T: Becamex Bình Dương|binh duong; Sông Lam Nghệ An (SLNA)|Sông Lam Nghệ An|SLNA; Thép Xanh Nam Định|nam dinh|clb nam dinh
S: Bình Định (Quy Nhơn Bình Định)|Bình Định|Quy Nhơn Bình Định; Hải Phòng FC|clb hai phong; Hồng Lĩnh Hà Tĩnh|ha tinh; Quảng Nam FC|quang nam; SHB Đà Nẵng|da nang; TP. Hồ Chí Minh FC|clb tphcm|cang sai gon; Đông Á Thanh Hóa
R: Cần Thơ (XSKT Cần Thơ)|Cần Thơ|XSKT Cần Thơ; Khánh Hòa FC (Sanna Khánh Hòa)|Khánh Hòa FC|Sanna Khánh Hòa|khanh hoa; Long An (Đồng Tâm Long An)|Long An|Đồng Tâm Long An; Ninh Bình (Xi măng The Vissai Ninh Bình)|Ninh Bình|Xi măng The Vissai Ninh Bình|vissai ninh binh; PVF-CAND; Sài Gòn FC; Than Quảng Ninh|quang ninh; Đồng Tháp
D: An Giang; Bình Phước; Công an TP.HCM (xưa)|Công an TP.HCM|xưa|catphcm; Hà Nội ACB|acb ha noi; Hòa Phát Hà Nội; Kiên Giang; Navibank Sài Gòn; XM Xuân Thành Sài Gòn|xuan thanh sai gon; Đắk Lắk
K: Hải Quan; Quân khu 4

// vn_geo_015 (krillion_vn_dives.json)
# Kể tên một tuyến quốc lộ hoặc tuyến đường cao tốc nổi tiếng tại Việt Nam ~ Tính tên tuyến quốc lộ (QL...) hoặc cao tốc có tên gọi phổ biến tại Việt Nam
P: Cao tốc Bắc - Nam; Cao tốc Hà Nội - Hải Phòng (QL5B)|Cao tốc Hà Nội - Hải Phòng|QL5B|ha noi hai phong; Cao tốc TP.HCM - Long Thành - Dầu Giây|long thanh dau giay; Quốc lộ 1A (QL1A)|Quốc lộ 1A|QL1A; Đường Hồ Chí Minh|duong hcm|ho chi minh
T: Cao tốc Nội Bài - Lào Cai|noi bai lao cai; Cao tốc Pháp Vân - Cầu Giẽ|phap van cau gie; Cao tốc TP.HCM - Trung Lương|trung luong
S: Cao tốc Bến Lức - Long Thành|ben luc long thanh; Cao tốc Dầu Giây - Phan Thiết|dau giay phan thiet; Cao tốc Hải Phòng - Hạ Long - Vân Đồn - Móng Cái|ha long mong cai; Cao tốc Trung Lương - Mỹ Thuận|trung luong my thuan; Cao tốc Đà Nẵng - Quảng Ngãi|da nang quang ngai; Quốc lộ 13 (QL13)|Quốc lộ 13|QL13; Quốc lộ 14 (QL14)|Quốc lộ 14|QL14; Quốc lộ 20 (QL20)|Quốc lộ 20|QL20; Quốc lộ 5 (QL5)|Quốc lộ 5|QL5; Quốc lộ 51 (QL51)|Quốc lộ 51|QL51; Quốc lộ 6 (QL6)|Quốc lộ 6|QL6; Đại lộ Thăng Long
R: Cao tốc Cam Lộ - La Sơn|cam lo la son; Cao tốc La Sơn - Túy Loan|la son tuy loan; Cao tốc Mai Sơn - Quốc lộ 45|mai son ql45; Cao tốc Nha Trang - Cam Lâm|nha trang cam lam; Cao tốc Vĩnh Hảo - Phan Thiết|vinh hao phan thiet; Quốc lộ 10 (QL10)|Quốc lộ 10|QL10; Quốc lộ 18 (QL18)|Quốc lộ 18|QL18; Quốc lộ 19 (QL19)|Quốc lộ 19|QL19; Quốc lộ 2 (QL2)|Quốc lộ 2|QL2; Quốc lộ 22 (QL22)|Quốc lộ 22|QL22; Quốc lộ 3 (QL3)|Quốc lộ 3|QL3; Quốc lộ 32 (QL32)|Quốc lộ 32|QL32
D: Quốc lộ 27 (QL27)|Quốc lộ 27|QL27; Quốc lộ 4D (QL4D)|Quốc lộ 4D|QL4D; Quốc lộ 60 (QL60)|Quốc lộ 60|QL60; Quốc lộ 80 (QL80)|Quốc lộ 80|QL80; Quốc lộ 9 (QL9)|Quốc lộ 9|QL9; Quốc lộ 91 (QL91)|Quốc lộ 91|QL91
K: Cao tốc Tuyên Quang - Phú Thọ; Quốc lộ 4C (Con đường Hạnh Phúc)|Quốc lộ 4C|Con đường Hạnh Phúc|ql4c|duong hanh phuc

// vn_genz_002 (krillion_vn_dives.json)
# Kể tên một nghệ sĩ Indie, Underground hoặc ca sĩ/rapper Gen Z nổi tiếng tại Việt Nam ~ Tính ca sĩ, rapper, nhạc sĩ hoặc ban nhạc indie phổ biến với khán giả trẻ VN
P: HIEUTHUHAI; MCK|rpt mck|nghiem vu hoang long; Wren Evans; tlinh|thao linh; Đen Vâu
T: Low G; Obito; Vũ.|hoang tu indie
S: AMEE; B Ray; Chillies; Da LAB; Grey D; HURRYKNG; Hoàng Dũng; Ngọt|ngot band|vu dinh trong thang; Orange; Phương Ly; Quang Hùng MasterD|quang hung; Quân A.P; Tăng Duy Tân; Đạt G
R: 24k.Right|bang co tay; Bình Gold; Bùi Trường Linh; Cá Hồi Hoang; Dế Choắt; JayKii; Madihu; Mỹ Anh; Phùng Khánh Linh; Phúc Du; Thịnh Suy; Vũ Thanh Vân
D: 7UPPERCUTS; Hải Sâm; ICD; Marzuz; Minh Tốc & Lam|minh toc va lam; Phạm Nguyên Ngọc; RichChoi; The Cassette; The Flob
K: Mạc Mai Sương; Xuanpac|cuong quang|xuanpacdontlie

// vn_geo_002 (krillion_vn_dives.json)
# Kể tên một tỉnh cũ của Việt Nam đã không còn tên cấp tỉnh riêng sau đợt sáp nhập năm 2025 ~ Chỉ tính các tỉnh cũ bị sáp nhập vào đơn vị hành chính mang tên tỉnh/thành khác
P: Bà Rịa - Vũng Tàu|vung tau|brvt; Bình Dương; Hà Giang; Quảng Nam
T: Bến Tre; Kon Tum; Nam Định; Thái Bình
S: Bình Thuận; Bình Định; Bắc Giang; Hòa Bình; Hải Dương; Kiên Giang; Long An; Quảng Bình; Vĩnh Phúc
R: Bình Phước; Bạc Liêu; Hà Nam; Ninh Thuận; Phú Yên; Sóc Trăng; Tiền Giang; Yên Bái
D: Hậu Giang; Trà Vinh; Đắk Nông
K: Bắc Kạn|bac can

// vn_life_002 (krillion_vn_dives.json)
# Kể tên một món đồ hay xuất hiện ở quán trà đá vỉa hè Việt Nam ~ Tính đồ ăn kèm, thức uống và vật dụng đặc trưng của quán trà đá vỉa hè
P: Ghế nhựa thấp (Ghế cóc)|Ghế nhựa thấp|Ghế cóc|ghe nhua; Hạt hướng dương|huong duong; Trà đá; Điếu cày (Thuốc lào)|Điếu cày|Thuốc lào
T: Kẹo lạc|keo dau phong; Nhân trần|nuoc nhan tran; Thuốc lá (Thăng Long / Vinataba)|Thuốc lá|thang long|vinataba
S: Bánh rán / Quẩy nóng|Bánh rán|Quẩy nóng|quay; Bò húc (Red Bull)|Bò húc|Red Bull; Bật lửa (Hộp quẹt)|Bật lửa|Hộp quẹt; Cà phê nâu / đen|Cà phê nâu|đen|ca phe; Cốc thủy tinh (Ly nhựa)|Cốc thủy tinh|Ly nhựa; Gạt tàn thuốc|gat tan; Kẹo cao su (Singum)|Kẹo cao su|Singum; Nước sấu; Nước vối; Sting dâu|sting; Thùng đá (Phích đá)|Thùng đá|Phích đá; Trà chanh; Trà xanh Không Độ|khong do; Ấm trà (Bình trà)|Ấm trà|Bình trà
R: Bàn cờ tướng|co tuong; Bánh chả; Bánh đậu xanh; Hạt bí; Hạt dưa; Hộp giấy ăn; Kẹo dồi; Nem chua nướng; Sữa chua nếp cẩm; Ô (Dù) che nắng lớn|o che nang|du lon
D: Báo giấy (Báo An ninh / Thể thao)|Báo giấy|bao an ninh|the thao; Hạt điều gói nhỏ; Lọ đường / Quả chanh tươi|Lọ đường|Quả chanh tươi|chanh tuoi; Sổ ghi nợ; Tăm tre
K: Kẹo kéo; Ống đóm châm thuốc lào|ong dom|que dom

// vn_his_002 (krillion_vn_dives.json)
# Kể tên một vị vua hoặc hoàng đế trong lịch sử Việt Nam ~ Tính theo miếu hiệu, thụy hiệu, niên hiệu hoặc tên húy phổ biến
P: Bảo Đại|nguyen phuc vinh thuy; Gia Long|nguyen anh; Lê Lợi|le thai to; Lý Thái Tổ|ly cong uan; Quang Trung|nguyen hue; Đinh Tiên Hoàng|dinh bo linh
T: Lê Thánh Tông|le tu thanh; Minh Mạng|minh menh; Ngô Quyền; Trần Nhân Tông|tran kham
S: Duy Tân; Hàm Nghi; Hồ Quý Ly; Khải Định; Lê Đại Hành|le hoan; Lý Nhân Tông|ly can duc; Lý Thánh Tông|ly nhat ton; Thành Thái; Trần Thái Tông|tran canh; Tự Đức
R: Lê Long Đĩnh|le ngoa trieu; Lê Tương Dực|vua lon; Lê Uy Mục|vua quy; Lý Chiêu Hoàng|ly phat kim; Mạc Đăng Dung|mac thai to; Thiệu Trị; Trần Anh Tông|tran thuyen; Trần Thánh Tông|tran hoang; Đồng Khánh
D: Cảnh Thịnh|nguyen quang toan; Dục Đức; Hiệp Hòa; Kiến Phúc; Lê Chiêu Thống; Lý Cao Tông; Trần Dụ Tông
K: Lê Trung Tông (Tiền Lê)|Lê Trung Tông|Tiền Lê|le long viet; Trần Thiếu Đế|tran an

// vn_lang_002 (krillion_vn_dives.json)
# Kể tên một từ tiếng Việt mượn từ tiếng Pháp (dùng phổ biến trong đời sống hằng ngày) ~ Tính các từ Việt hóa đã đi vào từ điển và lời nói hằng ngày (như xà phòng, bánh mì pa-tê...)
P: Bánh ga tô (Gato)|Bánh ga tô; Cà phê|cafe; Sô cô la; Xà phòng (Xà bông)|Xà phòng|Xà bông; Xúc xích
T: Ba lô; Bê tông; Cà vạt (Ca la vát)|Cà vạt|Ca la vát; Xi măng
S: Ban công; Búp bê; Bơ (Beurre)|Bơ|Beurre; Cà rốt; Cầu thang / Ga (Nhà ga)|Cầu thang / Ga|Nhà ga|Cầu thang|ga tau; Giăm bông (Dăm bông)|Giăm bông|Dăm bông; Pa tê; Phô mai (Pho mát)|Phô mai|Pho mát; Súp lơ; Xe buýt|buyt; Xà lách; Xích lô; Xăng; Áo sơ mi|so mi; Áo vest (Vét)|Áo vest|Vét|ao vet|vest; Ô tô
R: Bơm (Pompe)|Bơm|Pompe; Ca bin; Cáp treo / Dây cáp|Cáp treo|Dây cáp; Cờ lê; Ga lăng; Ghi đông; Găng tay|gang; Lốp xe; Phanh xe|phanh; Pê đan (Bàn đạp)|Pê đan|Bàn đạp; Săm pank / Sâm panh|Săm pank|Sâm panh; Săm xe; Sơ vin (Đóng thùng)|Sơ vin|Đóng thùng; Tua vít|to vit; Ắc quy
D: Cà mèn (Cặp lồng)|Cà mèn|Cặp lồng; Công tơ mét; Gác ba ga (Ba ga)|Gác ba ga|Ba ga; Lăng xê; Ma nơ canh; Rèm / Màn (Ri đô)|Rèm / Màn|Ri đô|Rèm|Màn; Táp lô
K: Xích líp (Líp xe đạp)|Xích líp|Líp xe đạp|lip xe; Ác mô ni ca

// vn_nat_009 (krillion_vn_dives.json)
# Kể tên một hiện tượng thời tiết, kiểu gió hoặc mùa vụ đặc trưng tại Việt Nam ~ Tính các hiện tượng khí hậu, gió mùa và mùa tự nhiên quen thuộc ở các vùng miền VN
P: Bão nhiệt đới (Mùa bão)|Bão nhiệt đới|Mùa bão; Gió mùa Đông Bắc; Mùa khô; Mùa mưa (Nam Bộ)|Mùa mưa|Nam Bộ; Trời nồm (Nồm ẩm miền Bắc)|Trời nồm|Nồm ẩm miền Bắc|nom am
T: Gió Lào (Gió phơn Tây Nam)|Gió Lào|Gió phơn Tây Nam|gio phon; Mùa nước nổi (Miền Tây)|Mùa nước nổi|Miền Tây; Mưa phùn; Rét nàng Bân
S: Băng giá / Mưa tuyết (Fansipan / Mẫu Sơn)|Băng giá / Mưa tuyết|Băng giá|Mưa tuyết|tuyet|fansipan|mau son; Gió heo may (Mùa thu Hà Nội)|Gió heo may|Mùa thu Hà Nội|heo may; Gió mùa Tây Nam; Hạn mặn (Xâm nhập mặn ĐBSCL)|Hạn mặn|Xâm nhập mặn ĐBSCL|xam nhap man; Lũ lụt miền Trung|lu lut; Lũ quét / Sạt lở đất|Lũ quét|Sạt lở đất; Mưa ngâu (Tháng 7 âm lịch)|Mưa ngâu|Tháng 7 âm lịch; Mưa rào mùa hạ|mua rao; Mưa đá; Nắng nóng gay gắt|nang nong; Rét đậm, rét hại; Sương muối; Sương mù; Áp thấp nhiệt đới
R: Dông lốc (Lốc xoáy)|Dông lốc|Lốc xoáy; Gió bấc; Gió nồm (Gió Đông Nam)|Gió nồm|Gió Đông Nam; Mưa bóng mây; Mưa bụi tháng Giêng|mua bui; Mưa dầm dề (Mưa thối đất thối cát)|Mưa dầm dề|Mưa thối đất thối cát|mua dam; Mưa tiểu mãn; Mưa trái mùa; Nắng hanh (Hanh khô mùa thu)|Nắng hanh|Hanh khô mùa thu|hanh kho; Rét cắt da cắt thịt / Rét đài|Rét cắt da cắt thịt|Rét đài; Rét ngọt
D: Mùa gặt / Vụ Đông Xuân|Mùa gặt|Vụ Đông Xuân; Nước lũ Tiểu Mãn; Vòi rồng trên biển|voi rong; Vụ Hè Thu
K: Nước nhảy bờ (Con nước rằm)|Nước nhảy bờ|Con nước rằm|con nuoc|nuoc|nuoc ram; Rét Lộc

// vn_spo_007 (krillion_vn_dives.json)
# Kể tên một đội tuyển Esports (Thể thao điện tử) nổi tiếng của Việt Nam ~ Tính các đội tuyển Việt Nam ở các bộ môn LMHT (VCS), Liên Quân Mobile (AOG), PUBG, Valorant, Tốc Chiến...
P: GAM Esports (GIGABYTE Marines)|GAM Esports|GIGABYTE Marines; SBTC Esports|sbtc; Saigon Phantom (SGP)|Saigon Phantom|SGP; Team Flash|flash
T: Saigon Buffalo (SGB / Phong Vũ Buffalo)|Saigon Buffalo|phong vu buffalo; V Gaming (One Star Esports)|V Gaming|One Star Esports; Vikings Esports (MVK)|Vikings Esports|MVK|vikings
S: BOX Gaming; Cerberus Esports (CES)|Cerberus Esports|CES|cerberus; EVOS Esports|evos; FAP Esports (FAPtv)|FAP Esports|FAPtv; HEAVY; Refund Gaming (PUBG)|Refund Gaming|PUBG|refund; Saigon Jokers (SAJ)|Saigon Jokers|SAJ; Team Secret (TS)|Team Secret; Team Whales|whales
R: Boba Marines; D'Xavier (PUBG Mobile)|D'Xavier|PUBG Mobile; Fancy United Esports (Valorant)|Fancy United Esports|Valorant|fancy united; Friends Forever Gaming (FFQ)|Friends Forever Gaming|FFQ; Full Louis; HQ Esports; Lowkey Esports; MDH Esports; MGN Blue Esports (MBE)|MGN Blue Esports|MBE; Team Secret Whales (TSW)|Team Secret Whales|TSW; Tân Voi Gaming (TDT / Super Nova)|Tân Voi Gaming|super nova
D: Adonis Esports; Cherry Esports; OverClockers; Percent Esports; Rainbow Warriors; Roy Esports
K: Hanoi Dragons; Ultimate Esports (UTM)|Ultimate Esports|UTM

// vn_cul_013 (krillion_vn_dives.json)
# Kể tên một dòng tranh dân gian truyền thống hoặc loại hình mỹ thuật cổ của Việt Nam ~ Tính các dòng tranh dân gian, nghệ thuật trang trí, điêu khắc truyền thống Việt Nam
P: Tranh Hàng Trống|hang trong; Tranh lụa; Tranh sơn mài|son mai; Tranh Đông Hồ|dong ho
T: Tranh Kim Hoàng|kim hoang; Tranh Làng Sình|lang sinh; Tranh khắc gỗ
S: Nghệ thuật khảm trai (Cẩn ốc xà cừ)|Nghệ thuật khảm trai|Cẩn ốc xà cừ|kham trai|can oc; Tranh cát; Tranh giấy xoắn / Giấy dó|Tranh giấy xoắn|Giấy dó|tranh giay do; Tranh gạo; Tranh kính Nam Bộ|tranh kinh; Tranh thêu tay (Thêu XQ / Quất Động)|Tranh thêu tay|tranh theu|theu xq|quat dong; Tranh trúc chỉ (Huế)|Tranh trúc chỉ|Huế|truc chi; Tranh tứ bình; Tranh Đông Hồ đám cưới chuột / Vinh hoa|Tranh Đông Hồ đám cưới chuột|Vinh hoa|dam cuoi chuot; Tranh đá quý (Lục Yên)|Tranh đá quý|Lục Yên
R: Gốm Chu Đậu (Hoa lam)|Gốm Chu Đậu|Hoa lam|gom hoa lam; Gốm hoa nâu (thời Lý - Trần)|Gốm hoa nâu|thời Lý - Trần; Gốm men ngọc; Gốm men rạn; Nghệ thuật khảm sành sứ (Lăng Khải Định)|Nghệ thuật khảm sành sứ|Lăng Khải Định|kham sanh su; Nghệ thuật pháp lam Huế|phap lam; Tranh gói vải; Tranh thờ Vũ Di|vu di; Tranh thờ Đạo giáo (Tranh cúng người Dao/Tày)|Tranh thờ Đạo giáo|tranh tho nguoi dao|tranh cung nguoi dao; Tranh thủy mặc Việt Nam; Tranh đồng (Gò đồng Đại Bái)|Tranh đồng|Gò đồng Đại Bái; Điêu khắc đình làng
D: Tranh lá bồ đề; Tranh thập vật; Tranh điệp (Tranh giấy điệp)|Tranh điệp|Tranh giấy điệp|giay diep; Tranh đốt gỗ (Bút lửa)|Tranh đốt gỗ|Bút lửa|tranh but lua
K: Tranh dân gian Nam Hoành|nam hoanh; Tranh dân gian Đồ Thế (Nam Bộ)|Tranh dân gian Đồ Thế|Nam Bộ|tranh do the

// vn_cul_014 (krillion_vn_dives.json)
# Kể tên một linh vật hoặc biểu tượng văn hóa truyền thống của Việt Nam ~ Tính các linh vật thần thoại, biểu tượng kiến trúc và biểu tượng văn hóa dân tộc VN
P: Chim Lạc; Cây tre; Hoa sen; Rồng (Rồng thời Lý / Trần)|Rồng|con rong|rong thoi ly|tran; Trống đồng Đông Sơn|trong dong
T: Nghê (Con Nghê Việt Nam)|Nghê|Con Nghê Việt Nam|con nghe|nghe viet|nghe viet nam; Phượng hoàng (Phụng)|Phượng hoàng|Phụng|phuong; Rùa (Cụ Rùa / Quy)|Rùa|con rua|cu rua
S: Chùa Một Cột; Con cò; Con trâu|trau; Cá chép hóa rồng|ca chep; Cây đa - Bến nước - Sân đình|da ben nuoc san dinh; Cóc ngậm tiền (Thiềm thừ)|Cóc ngậm tiền|Thiềm thừ; Hạc (Hạc cưỡi lưng rùa)|Hạc|Hạc cưỡi lưng rùa|con hac; Khuê Văn Các; Kỳ lân (Lân)|Kỳ lân|Lân; Nón lá; Tháp Rùa; Tứ linh (Long - Lân - Quy - Phụng)|Tứ linh|Long - Lân - Quy - Phụng; Tứ quý (Tùng - Cúc - Trúc - Mai)|Tứ quý|Tùng - Cúc - Trúc - Mai; Áo dài
R: Chim thần Garuda (văn hóa Chăm)|Chim thần Garuda|văn hóa Chăm|garuda; Chim uyên ương; Cửu đỉnh Huế; Dơi (Ngũ phúc lâm môn)|Dơi|Ngũ phúc lâm môn|con doi; Hổ phù (Mặt hổ phù)|Hổ phù|Mặt hổ phù; Ngựa đá / Voi đá (Lăng tẩm)|Ngựa đá / Voi đá|Lăng tẩm|Ngựa đá|Voi đá; Rắn thần Naga|naga; Sư tử đá (thời Lý)|Sư tử đá|thời Lý; Tỳ hưu
D: Bò thần Nandin|nandin; Kinnari (Tiên nữ đầu người mình chim)|Kinnari|Tiên nữ đầu người mình chim; Ngô đồng (Cây ngô đồng hoàng cung)|Ngô đồng|Cây ngô đồng hoàng cung|ngo dong hoang cung; Sấu đá (Cầu đá / Đình làng)|Sấu đá|dinh lang
K: Bình vôi ông bình vôi|ong binh voi; Xi vẫn (Kìm nóc mái đình)|Xi vẫn|Kìm nóc mái đình|kim noc

// vn_life_021 (krillion_vn_dives.json)
# Kể tên một trải nghiệm du lịch hoặc cung đường phượt nổi tiếng tại Việt Nam ~ Tính các hoạt động, tour, tuyến phượt đặc trưng thu hút du khách trong và ngoài nước
P: Phượt Hà Giang Loop (Cung đường Hà Giang)|Phượt Hà Giang Loop|Cung đường Hà Giang|ha giang loop|phuot ha giang; Săn mây Tà Xùa / Đà Lạt|Săn mây Tà Xùa|Đà Lạt|san may; Thả đèn hoa đăng phố cổ Hội An|tha den hoa dang; Đi du thuyền ngủ đêm trên Vịnh Hạ Long|du thuyen ha long; Đi thuyền Tràng An / Tam Cốc|Đi thuyền Tràng An|Tam Cốc
T: Chèo thuyền thúng rừng dừa Bảy Mẫu|rung dua bay mau|thuyen thung; Thám hiểm hang Sơn Đoòng / Tú Làn|Thám hiểm hang Sơn Đoòng|Tú Làn|tham hiem son doong; Đi chợ nổi Cái Răng sáng sớm|cho noi cai rang
S: Chinh phục đỉnh Fansipan (Cáp treo / Trekking)|Chinh phục đỉnh Fansipan|leo fansipan|cap treo|trekking; Chèo SUP sông Hàn / Hồ Tây / Hồ Tuyền Lâm|Chèo SUP sông Hàn|Hồ Tây|Hồ Tuyền Lâm|cheo sup; Lặn ngắm san hô Phú Quốc / Nha Trang / Cù Lao Chàm|Lặn ngắm san hô Phú Quốc|Nha Trang|Cù Lao Chàm|lan bien|lan san ho; Nghe ca Huế trên sông Hương|ca hue song huong; Ngắm lúa chín Mù Cang Chải / Hoàng Su Phì|Ngắm lúa chín Mù Cang Chải|Hoàng Su Phì|mu cang chai|ruong bac thang; Trekking Tà Năng - Phan Dũng|ta nang phan dung; Trải nghiệm phố đường tàu Hà Nội|pho duong tau; Tắm bùn khoáng Nha Trang|tam bun nha trang; Xem múa rối nước Thăng Long|mua roi nuoc; Đi cáp treo Hòn Thơm (Phú Quốc)|Đi cáp treo Hòn Thơm|Phú Quốc|cap treo hon thom; Đi tàu hỏa Bắc - Nam (Tàu Thống Nhất)|Đi tàu hỏa Bắc - Nam|Tàu Thống Nhất|tau hoa bac nam; Đi xe jeep đồi cát Mũi Né|doi cat mui ne|xe jeep; Đi xích lô dạo Phố Cổ Hà Nội|xich lo pho co; Đổ đèo Hải Vân bằng xe máy|deo hai van
R: Chinh phục cực Tây A Pa Chải|a pa chai; Chèo thuyền kayak Vịnh Lan Hạ|kayak lan ha; Chạy xe cung đường ven biển Vĩnh Hy - Bình Tiên|duong ven bien vinh hy; Cưỡi voi / Thăm voi Bản Đôn|Cưỡi voi|Thăm voi Bản Đôn|ban don; Ngắm bình minh Mũi Điện (Phú Yên)|Ngắm bình minh Mũi Điện|Phú Yên|binh minh mui dien; Ngủ nhà sàn bản Lác (Mai Châu)|Ngủ nhà sàn bản Lác|Mai Châu|ban lac mai chau; Nhảy dù lượn đèo Khau Phạ|du luon khau pha; Săn mùa nước nổi Rừng tràm Trà Sư|rung tram tra su; Trượt cát Bàu Trắng|bau trang; Tắm khoáng nóng Kim Bôi / Thanh Thủy / Quang Hanh|Tắm khoáng nóng Kim Bôi|Thanh Thủy|Quang Hanh|tam khoang nong; Xem rùa đẻ trứng ở Côn Đảo (Hòn Bảy Cạnh)|Xem rùa đẻ trứng ở Côn Đảo|Hòn Bảy Cạnh|xem rua de trung; Đi cầu kính Bạch Long (Mộc Châu)|Đi cầu kính Bạch Long|Mộc Châu|cau kinh bach long; Đi tàu cao tốc ra đảo Phú Quý|dao phu quy; Đi xe trượt ống núi Bà Đen / Datanla|Đi xe trượt ống núi Bà Đen|Datanla|xe truot ong
D: Canyoning (Vượt thác) Datanla|vuot thac datanla; Trekking Bidoup / Chư Yang Sin|Trekking Bidoup|Chư Yang Sin; Xem sếu đầu đỏ ở Tràm Chim|tram chim
K: Lướt ván diều ở Mũi Né / Mỹ Hòa (Ninh Thuận)|Lướt ván diều ở Mũi Né / Mỹ Hòa|Ninh Thuận|Lướt ván diều ở Mũi Né|Mỹ Hòa|luot van dieu; Ngủ lều săn dải Ngân Hà ở Tà Xùa / Mũi Yến|Ngủ lều săn dải Ngân Hà ở Tà Xùa|Mũi Yến|san dai ngan ha

// vn_life_022 (krillion_vn_dives.json)
# Kể tên một loại bánh kẹo đóng gói tuổi thơ quen thuộc của thế hệ 8x, 9x, 2k Việt Nam ~ Tính các loại bánh kẹo, snack bán ở tiệm tạp hóa gắn liền với tuổi thơ Việt Nam
P: Bim bim Oishi (Tôm cay / Phồng tôm)|Bim bim Oishi|oishi|tom cay; Bánh Choco-Pie; Kẹo dẻo Alpenliebe|alpenliebe; Kẹo mút Chupa Chups|chupa chups; Mì trẻ em (Mì gấu đỏ / Enaak)|Mì trẻ em|mi gau do|enaak
T: Bánh gấu nhân kem; Kẹo C trái tim (Kẹo ngậm C)|Kẹo C trái tim|Kẹo ngậm C|keo c|keo trai tim; Kẹo cao su Big Babol (có hình xăm)|Kẹo cao su Big Babol|có hình xăm|big babol; Kẹo cao su Con Vẹt (Doublemint)|Kẹo cao su Con Vẹt|Doublemint|keo con vet
S: Bánh AFC; Bánh Cosy; Bánh Oreo; Bánh Solite; Bánh gạo One-One; Bánh quy bơ Danisa|danisa; Bánh xốp Nabati|nabati; Kẹo Dynamite|dynamite; Kẹo Kopiko|kopiko; Kẹo Mentos|mentos; Kẹo Sugus|sugus; Kẹo dẻo Chip Chip (Haribo)|Kẹo dẻo Chip Chip|Haribo|keo chip chip; Kẹo kéo / Kẹo bông|Kẹo kéo|Kẹo bông; Kẹo sữa bò (White Rabbit / Kẹo sữa)|Kẹo sữa bò|white rabbit|keo sua; Snack O'Star (Swing)|Snack O'Star|Swing|ostar; Snack Poca / Lay's|Snack Poca|Lay's|poca; Sữa chua túi (Sữa chua bịch)|Sữa chua túi|Sữa chua bịch; Thạch rau câu Long Hải|thach long hai; Ô mai xí muội (Ô mai dây / Hoa đào)|Ô mai xí muội|o mai day|o mai hoa dao|hoa dao
R: Bánh tai heo; Bánh trứng Tipo|banh tipo; Bánh ống gạo (Bỏng ống)|Bánh ống gạo|Bỏng ống; Kẹo dẻo Zoo / Gấu|Kẹo dẻo Zoo|Gấu|keo deo; Kẹo kéo mạch nha|keo mach nha; Kẹo ngậm Cool Air|cool air; Kẹo nổ (Popping candy)|Kẹo nổ|Popping candy; Kẹo sáo (Thổi kêu)|Kẹo sáo|Thổi kêu; Kẹo sô cô la đá (Kẹo sỏi)|Kẹo sô cô la đá|Kẹo sỏi; Kẹo sô cô la đồng tiền|socola dong tien; Kẹo đồng hồ / Kẹo nhẫn kim cương|Kẹo đồng hồ|Kẹo nhẫn kim cương|keo nhan
D: Bánh kẹp kem (Bánh ốc quế)|Bánh kẹp kem|Bánh ốc quế; Bánh quy Marie (Kinh Đô)|Bánh quy Marie|Kinh Đô|banh marie; Bánh quy sâm banh (Bánh champagne)|Bánh quy sâm banh|Bánh champagne|banh sam banh; Kẹo Hải Hà (Kẹo Chew / Xốp)|Kẹo Hải Hà|keo chew; Kẹo cao su Hubba Bubba|hubba bubba
K: Bánh bích quy Hải Châu (Lương khô)|Bánh bích quy Hải Châu|Lương khô|luong kho hai chau; Kẹo mút sữa bò Milkita|milkita

// vn_art_001 (krillion_vn_dives.json)
# Kể tên một họa sĩ, nhà điêu khắc hoặc kiến trúc sư nổi tiếng của Việt Nam ~ Tính các danh họa, nghệ sĩ tạo hình, kiến trúc sư Việt Nam từ thời Mỹ thuật Đông Dương đến nay
P: Bùi Xuân Phái|pho phai; Nguyễn Gia Trí; Tô Ngọc Vân
T: Lê Phổ; Nguyễn Sáng; Nguyễn Tư Nghiêm; Ngô Viết Thụ (Kiến trúc sư)|Ngô Viết Thụ|Kiến trúc sư
S: Diệp Minh Châu; Dương Bích Liên; Mai Trung Thứ; Nguyễn Phan Chánh; Thành Chương; Trần Văn Cẩn; Vũ Cao Đàm
R: Lê Thiết Cương; Lê Thị Lựu; Lưu Công Nhân; Nam Sơn (Nguyễn Vạn Thọ)|Nam Sơn|Nguyễn Vạn Thọ; Nguyễn Quân; Nguyễn Tường Lân; Nguyễn Đỗ Cung; Phạm An Hải; Trần Lưu Hậu; Đặng Xuân Hòa
D: Hoàng Như Tiếp; Lê Công Thành; Nguyễn Cao Luyện; Trần Phúc Duyên; Tạ Tỵ; Đinh Cường; Điềm Phùng Thị
K: Nguyễn Khang; Trần Bình Lộc

// vn_cul_012 (krillion_vn_dives.json)
# Kể tên một bảo tàng nổi tiếng tại Việt Nam ~ Tính các bảo tàng lịch sử, nghệ thuật, quân sự, chuyên ngành mở cửa tham quan tại VN
P: Bảo tàng Chứng tích Chiến tranh|chung tich chien tranh; Bảo tàng Dân tộc học Việt Nam|dan toc hoc|dan toc hoc viet nam; Bảo tàng Hồ Chí Minh|ho chi minh; Bảo tàng Lịch sử Quân sự Việt Nam|lich su quan su|lich su quan su viet nam
T: Bảo tàng Mỹ thuật TP.HCM|my thuat tphcm; Bảo tàng Mỹ thuật Việt Nam|my thuat viet nam; Bảo tàng Phụ nữ Việt Nam|phu nu viet nam
S: Bảo tàng Chiến thắng Điện Biên Phủ|dien bien phu|chien thang dien bien phu; Bảo tàng Hà Nội|ha noi; Bảo tàng Hải dương học (Nha Trang)|Bảo tàng Hải dương học|Nha Trang|hai duong hoc|hai duong hoc nha trang; Bảo tàng Lịch sử Quốc gia|lich su quoc gia; Bảo tàng Lịch sử TP.HCM|lich su tp hcm; Bảo tàng Quảng Ninh|quang ninh; Bảo tàng Thế giới Cà phê (Buôn Ma Thuột)|Bảo tàng Thế giới Cà phê|Buôn Ma Thuột|the gioi ca phe|the gioi ca phe buon ma thuot; Bảo tàng Điêu khắc Chăm (Đà Nẵng)|Bảo tàng Điêu khắc Chăm|Đà Nẵng|dieu khac cham|dieu khac cham da nang
R: Bảo tàng Biệt động Sài Gòn|biet dong sai gon; Bảo tàng Cổ vật Cung đình Huế|co vat cung dinh hue; Bảo tàng Gốm sứ Bát Tràng|gom bat trang|gom su bat trang; Bảo tàng Phòng không - Không quân|phong khong khong quan; Bảo tàng Quang Trung (Bình Định)|Bảo tàng Quang Trung|Bình Định|quang trung|quang trung binh dinh; Bảo tàng Thiên nhiên Việt Nam|thien nhien viet nam; Bảo tàng Tôn Đức Thắng|ton duc thang; Bảo tàng Y học cổ truyền Việt Nam (FITO)|Bảo tàng Y học cổ truyền Việt Nam|FITO|y hoc co truyen|y hoc co truyen viet nam fito|y hoc co truyen viet nam; Bảo tàng Áo dài|ao dai; Bảo tàng Đặc công|dac cong
D: Bảo tàng Văn hóa các dân tộc Việt Nam (Thái Nguyên)|Bảo tàng Văn hóa các dân tộc Việt Nam|Thái Nguyên|van hoa cac dan toc|van hoa cac dan toc viet nam thai nguyen|van hoa cac dan toc viet nam; Bảo tàng Văn học Việt Nam|van hoc viet nam; Bảo tàng Xô Viết Nghệ Tĩnh|xo viet nghe tinh; Bảo tàng Đắk Lắk|dak lak; Bảo tàng Địa chất Việt Nam|dia chat|dia chat viet nam
K: Bảo tàng Không gian văn hóa Mường|khong gian van hoa muong; Bảo tàng Vũ khí cổ Robert Taylor (Vũng Tàu)|Bảo tàng Vũ khí cổ Robert Taylor|Vũng Tàu|vu khi co|vu khi co robert taylor vung tau|vu khi co robert taylor

// vn_life_017 (krillion_vn_dives.json)
# Kể tên một bệnh viện lớn, nổi tiếng tại Việt Nam ~ Tính các bệnh viện công lập tuyến trung ương, tuyến tỉnh và bệnh viện tư nhân lớn tại VN
P: Bệnh viện Bạch Mai|bach mai; Bệnh viện Chợ Rẫy|cho ray; Bệnh viện Trung ương Quân đội 108|vien 108|benh vien 108|trung uong quan doi 108; Bệnh viện Từ Dũ|tu du; Bệnh viện Việt Đức|viet duc
T: Bệnh viện K|vien k; Bệnh viện Nhi Trung ương|nhi trung uong; Bệnh viện Quân y 175|vien 175|quan y 175; Bệnh viện Đại học Y Dược TP.HCM|dai hoc y duoc|dai hoc y duoc tp hcm
S: Bệnh viện FV; Bệnh viện Hùng Vương|hung vuong; Bệnh viện Nhi Đồng 1|nhi dong 1; Bệnh viện Nhi Đồng 2|nhi dong 2; Bệnh viện Nhân dân 115|nhan dan 115; Bệnh viện Nhân dân Gia Định|gia dinh|nhan dan gia dinh; Bệnh viện Phụ sản Hà Nội|phu san ha noi; Bệnh viện Phụ sản Trung ương (Viện C)|Bệnh viện Phụ sản Trung ương|Viện C|phu san trung uong|phu san trung uong vien c; Bệnh viện Trung ương Huế|trung uong hue; Bệnh viện Vinmec|vinmec; Bệnh viện Đa khoa Tâm Anh|tam anh|da khoa tam anh; Bệnh viện Đại học Y Hà Nội|dai hoc y ha noi
R: Bệnh viện Bệnh Nhiệt đới|nhiet doi|benh nhiet doi; Bệnh viện Chấn thương Chỉnh hình|chan thuong chinh hinh; Bệnh viện Da liễu Trung ương|da lieu|da lieu trung uong; Bệnh viện E|vien e; Bệnh viện Huyết học - Truyền máu Trung ương|huyet hoc|huyet hoc truyen mau trung uong; Bệnh viện Hữu Nghị (Việt Xô)|Bệnh viện Hữu Nghị|Việt Xô|huu nghi|huu nghi viet xo; Bệnh viện Mắt Trung ương|mat trung uong; Bệnh viện Quân y 103|vien 103|quan y 103; Bệnh viện Răng Hàm Mặt|rang ham mat; Bệnh viện Tai Mũi Họng Trung ương|tai mui hong|tai mui hong trung uong; Bệnh viện Thanh Nhàn|thanh nhan; Bệnh viện Ung Bướu TP.HCM|ung buou|ung buou tp hcm; Bệnh viện Xanh Pôn (Saint Paul)|Bệnh viện Xanh Pôn|Saint Paul|xanh pon|xanh pon saint paul
D: Bệnh viện Hữu nghị Việt Tiệp (Hải Phòng)|Bệnh viện Hữu nghị Việt Tiệp|Hải Phòng|viet tiep|huu nghi viet tiep hai phong|huu nghi viet tiep; Bệnh viện Nguyễn Tri Phương|nguyen tri phuong; Bệnh viện Phổi Trung ương|benh vien phoi|phoi trung uong; Bệnh viện Tim Hà Nội / Viện Tim TP.HCM|Bệnh viện Tim Hà Nội|Viện Tim TP.HCM|vien tim|tim ha noi vien tim tp hcm|tim ha noi; Bệnh viện Trung ương Thái Nguyên|trung uong thai nguyen; Bệnh viện Trưng Vương|trung vuong
K: Bệnh viện Lão khoa Trung ương|lao khoa|lao khoa trung uong; Bệnh viện Phong - Da liễu Quy Hòa|quy hoa|phong da lieu quy hoa

// vn_life_018 (krillion_vn_dives.json)
# Kể tên một khu du lịch, công viên giải trí hoặc tổ hợp nghỉ dưỡng nổi tiếng tại Việt Nam ~ Tính các công viên chủ đề, khu du lịch sinh thái, khu nghỉ dưỡng có tên riêng nổi tiếng
P: Bà Nà Hills|sun world ba na hills|ba na; Công viên Văn hóa Đầm Sen; Khu du lịch Suối Tiên|suoi tien; VinWonders (Vinpearl Land)|VinWonders|Vinpearl Land|vinpearl
T: Grand World Phú Quốc|grand world; Sun World Fansipan Legend|fansipan legend; Đại Nam Văn Hiến|dai nam
S: Công viên Nước Hồ Tây; Công viên Thống Nhất (Hà Nội)|Công viên Thống Nhất|Hà Nội; Công viên Thủ Lệ (Vườn thú Hà Nội)|Công viên Thủ Lệ|Vườn thú Hà Nội|thu le; Khu du lịch Bửu Long|buu long; Khu du lịch Hồ Mây (Vũng Tàu)|Khu du lịch Hồ Mây|Vũng Tàu|ho may vung tau; Khu du lịch Núi Thần Tài|nui than tai; Khu du lịch Tam Chúc|tam chuc; Khu du lịch Tràng An|trang an; Sun World Hạ Long|ha long park; Thiên Đường Bảo Sơn|bao son; Thung lũng Tình Yêu (Đà Lạt)|Thung lũng Tình Yêu|Đà Lạt; Thảo Cầm Viên Sài Gòn|thao cam vien
R: Công viên Châu Á (Asia Park / Da Nang Downtown)|Công viên Châu Á|asia park|da nang downtown; Flamingo Đại Lải|dai lai; Khu du lịch Ao Vua|ao vua; Khu du lịch Cồn Phụng|con phung|phung; Khu du lịch Hòn Tằm|hon tam; Khu du lịch Khoang Xanh - Suối Tiên|khoang xanh|khoang xanh suoi tien; Khu du lịch Lan Vương (Bến Tre)|Khu du lịch Lan Vương|Bến Tre|lan vuong|lan vuong ben tre; Khu du lịch Mỹ Khánh (Cần Thơ)|Khu du lịch Mỹ Khánh|Cần Thơ|my khanh|my khanh can tho; Khu du lịch Sơn Tiên (The Amazing Bay)|Khu du lịch Sơn Tiên|The Amazing Bay|son tien|son tien the amazing bay; Khu du lịch Thác Giang Điền|giang dien|thac giang dien; Khu du lịch Tà Cú|ta cu; Làng văn hóa các dân tộc Việt Nam (Đồng Mô)|Làng văn hóa các dân tộc Việt Nam|Đồng Mô|lang van hoa|van hoa cac dan toc viet nam dong mo|van hoa cac dan toc viet nam
D: Công viên Suối Mơ|suoi mo; Công viên Ấn tượng Hội An|ky uc hoi an; Khu du lịch Cổng Trời Đông Giang|dong giang|cong troi dong giang; Khu du lịch Rừng Madagui|madagui|rung madagui
K: Khu du lịch Bò Cạp Vàng|bo cap vang; Khu du lịch Trăm Trứng|tram trung

// vn_his_013 (krillion_vn_dives.json)
# Kể tên một cụm tháp Chăm cổ tại Việt Nam ~ Tính các tháp hoặc khu đền tháp Chăm Pa còn tồn tại ở miền Trung Việt Nam
P: Thánh địa Mỹ Sơn|my son; Tháp Bà Ponagar (Nha Trang)|Tháp Bà Ponagar|Nha Trang|ponagar|thap ba|ba ponagar nha trang|ba ponagar
T: Tháp Bánh Ít (Bình Định)|Tháp Bánh Ít|Bình Định|banh it binh dinh; Tháp Po Klong Garai (Ninh Thuận)|Tháp Po Klong Garai|Ninh Thuận|po klong garai|po klong garai ninh thuan; Tháp Đôi (Quy Nhơn)|Tháp Đôi|Quy Nhơn|doi quy nhon
S: Tháp Nhạn (Phú Yên)|Tháp Nhạn|Phú Yên|nhan phu yen|nhan; Tháp Poshanu (Bình Thuận)|Tháp Poshanu|Bình Thuận|poshanu|phu hai|poshanu binh thuan
R: Tháp Bằng An (Quảng Nam)|Tháp Bằng An|Quảng Nam|bang an|bang an quang nam; Tháp Mỹ Khánh (Huế)|Tháp Mỹ Khánh|Huế|my khanh|my khanh hue
D: Phật viện Đồng Dương|dong duong; Tháp Mỹ Thạnh|my thanh; Tháp Yang Prong (Đắk Lắk)|Tháp Yang Prong|Đắk Lắk|yang prong|yang prong dak lak

// vn_edu_002 (krillion_vn_dives.json)
# Kể tên một môn học chính khóa ở bậc tiểu học, THCS hoặc THPT tại Việt Nam ~ Tính theo chương trình GDPT 2006 và GDPT 2018 của Bộ Giáo dục và Đào tạo
P: Hóa học; Lịch sử; Ngữ văn (Tiếng Việt)|Ngữ văn|Tiếng Việt|viet; Tiếng Anh|ngoai ngu; Toán học (Toán)|Toán học|Toán; Vật lý; Địa lý
T: Giáo dục công dân|gdcd; Giáo dục quốc phòng và an ninh|gdqp|quoc phong; Tin học
S: Công nghệ; Khoa học Tự nhiên (GDPT 2018)|Khoa học Tự nhiên|GDPT 2018|khtn; Mỹ thuật; Sinh học|sinh; Thể dục (Giáo dục thể chất)|Thể dục|Giáo dục thể chất|gdtc; Tự nhiên và Xã hội|tnxh; Âm nhạc
R: Giáo dục Kinh tế và Pháp luật|ktpl|kinh te phap luat; Giáo dục địa phương|gddp; Hoạt động trải nghiệm, hướng nghiệp|hdtn|trai nghiem; Khoa học (Tiểu học)|Khoa học|Tiểu học; Tiếng Hàn; Tiếng Nhật|nhat; Tiếng Trung Quốc|tieng trung|trung quoc; Tập làm văn / Tập đọc / Chính tả|Tập làm văn|Tập đọc|Chính tả
D: Tiếng Nga; Tiếng Đức
K: Chào cờ / Sinh hoạt lớp|Chào cờ|Sinh hoạt lớp; Tiếng dân tộc thiểu số|dan toc thieu so

// vn_biz_003 (krillion_vn_dives.json)
# Kể tên một trường đại học nổi tiếng tại Việt Nam ~ Tính các trường đại học công lập và tư thục tại Việt Nam
P: Đại học Bách khoa Hà Nội|hust|bach khoa ha noi; Đại học Bách khoa TP.HCM|hcmut|bach khoa tphcm; Đại học FPT|fptu; Đại học Kinh tế Quốc dân (NEU)|Đại học Kinh tế Quốc dân|NEU|kinh te quoc dan|kinh te quoc dan neu; Đại học Ngoại thương (FTU)|Đại học Ngoại thương|FTU|ngoai thuong|ngoai thuong ftu
T: Đại học Công nghệ Thông tin (UIT)|Đại học Công nghệ Thông tin|UIT|cong nghe thong tin uit|cong nghe thong tin; Đại học Khoa học Tự nhiên (HCMUS / HUS)|Đại học Khoa học Tự nhiên|khtn|hcmus|khoa hoc tu nhien hcmus hus|khoa hoc tu nhien; Đại học Kinh tế TP.HCM (UEH)|Đại học Kinh tế TP.HCM|UEH|kinh te tphcm|kinh te tp hcm ueh; Đại học Y Hà Nội|y ha noi
S: Học viện Công nghệ Bưu chính Viễn thông (PTIT)|Học viện Công nghệ Bưu chính Viễn thông|PTIT|buu chinh vien thong; Đại học Công nghệ - ĐHQGHN (UET)|Đại học Công nghệ - ĐHQGHN|UET|cong nghe dhqghn uet|cong nghe dhqghn; Đại học Cần Thơ|can tho; Đại học Huế; Đại học Khoa học Xã hội và Nhân văn|ussh|nhan van|khoa hoc xa hoi va nhan van; Đại học Luật Hà Nội / TP.HCM|Đại học Luật Hà Nội|TP.HCM|ulaw|dai hoc luat|luat ha noi tp hcm|luat ha noi; Đại học RMIT Việt Nam|rmit|rmit viet nam; Đại học Sư phạm Hà Nội|hnue|su pham ha noi; Đại học Sư phạm TP.HCM|hcmue|su pham tphcm; Đại học Tôn Đức Thắng (TDTU)|Đại học Tôn Đức Thắng|TDTU|ton duc thang|ton duc thang tdtu; Đại học VinUni|vinuni; Đại học Y Dược TP.HCM|y duoc tphcm; Đại học Đà Nẵng (Bách khoa Đà Nẵng)|Đại học Đà Nẵng|Bách khoa Đà Nẵng|da nang bach khoa da nang|da nang
R: Học viện Báo chí và Tuyên truyền (AJC)|Học viện Báo chí và Tuyên truyền|AJC|bao chi tuyen truyen; Học viện Ngoại giao (DAV)|Học viện Ngoại giao|DAV; Học viện Ngân hàng|hvnh; Học viện Tài chính (AOF)|Học viện Tài chính|AOF; Đại học Công nghiệp (HaUI / IUH)|Đại học Công nghiệp|haui|cong nghiep|cong nghiep haui iuh; Đại học Duy Tân|duy tan; Đại học Giao thông Vận tải|gtvt|giao thong van tai; Đại học Hoa Sen|hoa sen; Đại học Kiến trúc|kien truc; Đại học Sư phạm Kỹ thuật TP.HCM (HCMUTE)|Đại học Sư phạm Kỹ thuật TP.HCM|HCMUTE|spkt|su pham ky thuat tp hcm hcmute|su pham ky thuat tp hcm; Đại học Thương mại (TMU)|Đại học Thương mại|TMU|thuong mai|thuong mai tmu; Đại học Văn Lang|van lang; Đại học Xây dựng Hà Nội (HUCE)|Đại học Xây dựng Hà Nội|HUCE|xay dung|xay dung ha noi huce|xay dung ha noi
D: Đại học Dược Hà Nội|duoc ha noi; Đại học Hàng hải Việt Nam|vimaru|hang hai|hang hai viet nam; Đại học Lâm nghiệp|vnuf|lam nghiep; Đại học Mỏ - Địa chất|humg|mo dia chat; Đại học Mỹ thuật Việt Nam|yet kieu|my thuat viet nam; Đại học Quy Nhơn|quy nhon; Đại học Thủy lợi|thuy loi; Đại học Vinh|vinh; Đại học Đà Lạt|da lat
K: Đại học Fulbright Việt Nam|fulbright|fulbright viet nam; Đại học Việt Đức (VGU)|Đại học Việt Đức|VGU|viet duc|viet duc vgu

// vn_biz_004 (krillion_vn_dives.json)
# Kể tên một tập đoàn lớn hoặc doanh nghiệp công nghệ hàng đầu của Việt Nam ~ Tính các tập đoàn đa ngành, công nghệ, viễn thông, bán lẻ, công nghiệp có trụ sở tại Việt Nam
P: FPT|tap doan fpt; VNG (Zalo)|VNG|Zalo; Viettel|tap doan viettel; Vingroup (VinFast)|Vingroup|VinFast
T: Hòa Phát|phat; Masan Group|masan; Thế Giới Di Động (MWG)|Thế Giới Di Động|MWG|dien may xanh
S: Be Group; EVN (Điện lực Việt Nam)|EVN|Điện lực Việt Nam; MoMo|vi momo; MobiFone; Petrovietnam (PVN)|Petrovietnam|PVN|dau khi viet nam; Sun Group; THACO (Trường Hải)|THACO|Trường Hải; Tiki; VNPAY; VNPT (VinaPhone)|VNPT|VinaPhone; Vietjet Air|vietjet; Vietnam Airlines; Xanh SM
R: BKAV; Base.vn|base; CMC Corporation; Coteccons; DOJI; Giao Hàng Nhanh (GHN)|Giao Hàng Nhanh|GHN; Giao Hàng Tiết Kiệm (GHTK)|Giao Hàng Tiết Kiệm|GHTK; KiotViet; MISA; Novaland; PNJ (Vàng bạc Đá quý Phú Nhuận)|PNJ|Vàng bạc Đá quý Phú Nhuận; SJC; Sapo; VTC; Đất Xanh
D: BRG Group; Becamex IDC|becamex; Geleximco; Gemadept; REE (Cơ Điện Lạnh)|REE|Cơ Điện Lạnh; Sendo; Sovico; T&T Group; Vinasoy
K: Elsa Speak|elsa; Sky Mavis

// vn_his_009 (krillion_vn_dives.json)
# Kể tên một lăng tẩm vua Nguyễn hoặc công trình kiến trúc nổi tiếng trong Quần thể di tích Cố đô Huế ~ Tính các lăng vua, điện, cổng, cung, chùa thuộc cụm di tích Cố đô Huế
P: Chùa Thiên Mụ; Lăng Khải Định|ung lang; Lăng Minh Mạng|hieu lang; Lăng Tự Đức|khiem lang; Ngọ Môn; Điện Thái Hòa
T: Cung An Định; Lăng Gia Long|thien tho lang; Tử Cấm Thành
S: Kỳ Đài (Cột cờ Huế)|Kỳ Đài|Cột cờ Huế; Lăng Dục Đức (An Lăng)|Lăng Dục Đức|An Lăng; Lăng Thiệu Trị|xuong lang; Lăng Đồng Khánh|tu lang; Điện Kiến Trung; Đàn Nam Giao
R: Cung Diên Thọ; Cung Trường Sanh; Cửu Vị Thần Công; Cửu Đỉnh; Duyệt Thị Đường; Hiển Lâm Các; Hổ Quyền; Nghênh Lương Đình; Phu Văn Lâu; Thế Miếu (Thế Tổ Miếu)|Thế Miếu|Thế Tổ Miếu; Điện Hòn Chén
D: Lầu Tứ Phương Vô Sự|tu phuong vo su; Thái Bình Lâu; Tàng Thơ Lâu; Điện Cần Chánh; Điện Long An; Đàn Xã Tắc
K: Võ Thánh (Võ Miếu Huế)|Võ Thánh|Võ Miếu Huế; Văn Thánh (Văn Miếu Huế)|Văn Thánh|Văn Miếu Huế|van thanh hue

// vn_his_010 (krillion_vn_dives.json)
# Kể tên một nhà khoa học, bác sĩ, nhà giáo hoặc danh nhân văn hóa nổi tiếng của Việt Nam ~ Tính các nhân vật lịch sử và hiện đại có đóng góp lớn cho khoa học, y học, giáo dục, văn hóa VN
P: Chu Văn An; Hải Thượng Lãn Ông (Lê Hữu Trác)|Hải Thượng Lãn Ông|Lê Hữu Trác; Lương Thế Vinh; Ngô Bảo Châu|gs ngo bao chau
T: Lê Quý Đôn; Trần Đại Nghĩa; Tuệ Tĩnh; Tôn Thất Tùng
S: Lê Văn Hưu; Lương Định Của; Mạc Đĩnh Chi; Nguyễn Bỉnh Khiêm (Trạng Trình)|Nguyễn Bỉnh Khiêm|Trạng Trình; Nguyễn Hiền; Nguyễn Trường Tộ; Nguyễn Văn Huyên; Ngô Sĩ Liên; Phan Bội Châu; Phan Châu Trinh; Phạm Ngọc Thạch; Trương Vĩnh Ký; Tạ Quang Bửu; Võ Tòng Xuân; Đặng Văn Ngữ
R: Hoàng Tụy; Lê Văn Thiêm; Nguyễn Cảnh Toàn; Nguyễn Lân; Phan Huy Chú; Trần Quốc Vượng; Trần Văn Giàu; Trần Văn Khê; Trịnh Xuân Thuận; Đàm Thanh Sơn; Đào Duy Anh
D: Bùi Huy Đáp; Dương Quảng Hàm; Hồ Đắc Di; Nguyễn Khắc Viện; Nguyễn Thiện Thành; Nguyễn Văn Tố; Vũ Hà Văn
K: Hoàng Xuân Hãn; Vũ Hữu

// vn_biz_001 (krillion_vn_dives.json)
# Kể tên một thương hiệu Việt Nam nổi tiếng trong lĩnh vực thực phẩm, đồ uống hoặc tiêu dùng nhanh (FMCG) ~ Tính các thương hiệu có nguồn gốc từ Việt Nam (kể cả đã bán cổ phần)
P: Bia Sài Gòn (Sabeco)|Bia Sài Gòn|Sabeco; Highlands Coffee|highlands; Mì Hảo Hảo (Acecook VN)|Mì Hảo Hảo|Acecook VN|hao hao; Trung Nguyên (G7)|Trung Nguyên|ca phe g7; Vinamilk
T: Biti's; Kinh Đô; Phúc Long; TH True Milk
S: Bia 333; Bia Hà Nội (Habeco)|Bia Hà Nội|Habeco; Chinsu / Nam Ngư (Masan)|Chinsu / Nam Ngư|Masan|Chinsu|Nam Ngư; Cộng Cà Phê; Katinat; Miliket; Nutifood; Omachi; Rạng Đông; The Coffee House; Thiên Long (Bút bi)|Thiên Long|Bút bi; Tân Hiệp Phát (Trà Dr Thanh / Number 1)|Tân Hiệp Phát|dr thanh|number 1; Vifon
R: Bia Huda|huda; Bibica; Bột giặt Net / Lix / ABA|Bột giặt Net|Lix|ABA|bot giat aba; Cao Sao Vàng; Cholimex; Cocoon; Cà phê Phố / Vinacafé|Cà phê Phố|Vinacafé; Hải Hà (Haihaco)|Hải Hà|Haihaco; Kem Tràng Tiền; Nhựa Duy Tân|duy tan; Nhựa Tiền Phong; Nước khoáng Vĩnh Hảo; Sao Thái Dương; Tường An; Vissan; Điện Quang
D: Bánh kẹo Hữu Nghị|huu nghi; Bánh mì Huynh Hoa / Như Lan|Bánh mì Huynh Hoa|Như Lan; Dầu gió Trường Sơn; Gạch Đồng Tâm|dong tam; Nước khoáng Quang Hanh|quang hanh; Sữa Mộc Châu|moc chau milk; Xá xị Chương Dương|chuong duong
K: Kem đánh răng Dạ Lan|da lan; Xà bông Cô Ba

// vn_nat_004 (krillion_vn_dives.json)
# Kể tên một hang động tự nhiên nổi tiếng tại Việt Nam ~ Tính các hang động mở cửa tham quan hoặc nổi tiếng về địa chất tại Việt Nam
P: Hang Sơn Đoòng|son doong; Hang Sửng Sốt|sung sot; Động Phong Nha; Động Thiên Đường|thien duong
T: Hang Pác Bó|pac bo; Hang Én; Động Hương Tích|huong tich
S: Hang Luồn; Hang Múa; Hang Tú Làn|tu lan; Hang Đầu Gỗ|dau go; Tam Cốc (Hang Cả, Hang Hai, Hang Ba)|Tam Cốc|hang ca hang hai hang ba; Động Ngườm Ngao|nguom ngao; Động Thiên Cung|thien cung
R: Hang Cò / Hang Tiên|Hang Cò|Hang Tiên; Hang Dơi (Mộc Châu)|Hang Dơi|Mộc Châu; Hang Pygmy|pygmy; Hang Tối; Hang Va; Động Am Tiên|am tien; Động Huyền Không (Ngũ Hành Sơn)|Động Huyền Không|Ngũ Hành Sơn|huyen khong; Động Nhị Thanh|nhi thanh; Động Tam Thanh|tam thanh; Động Tiên Sơn|tien son; Động Địch Lộng|dich long
D: Hang Ba (Quảng Bình)|Hang Ba|Quảng Bình; Hang Chà Lòi|cha loi; Hang Con Moong|con moong|moong; Động Hoa Sơn; Động Sơn Mộc Hương|son moc huong
K: Hang Chư Bluk (Hang động núi lửa Krông Nô)|Hang Chư Bluk|Hang động núi lửa Krông Nô|chu bluk; Động Pu Sam Cáp|pu sam cap

// vn_biz_006 (krillion_vn_dives.json)
# Kể tên một chuỗi siêu thị, cửa hàng tiện lợi hoặc trung tâm thương mại phổ biến tại Việt Nam ~ Tính cả thương hiệu nội địa và thương hiệu quốc tế hoạt động rộng rãi tại Việt Nam
P: AEON Mall|aeon; Bách Hóa Xanh; Circle K; Co.opmart; GO! (Big C)|GO!|Big C; WinMart (VinMart)|WinMart|VinMart
T: 7-Eleven; GS25; Vincom (Vincom Center / Mega Mall)|Vincom|vincom center|mega mall
S: Crescent Mall; Emart; FamilyMart; Gigamall; Lotte Mart|lotte; MM Mega Market (Metro)|MM Mega Market|Metro|mega market; Ministop; Royal City; SC VivoCity|vivocity; Saigon Centre; Takashimaya; Thiso Mall; Times City; Vạn Hạnh Mall
R: Annam Gourmet; BRG Mart; Diamond Plaza; Estella Place; FujiMart; Kingfoodmart; LanChi Mart|lan chi; Muji; Satramart / Satrafoods|Satramart|Satrafoods|satra; Tops Market; Tràng Tiền Plaza
D: Hapro Mart|hapro; Intimex; Kohnan; Matsukiyo; Tứ Sơn (An Giang)|Tứ Sơn|An Giang|sieu thi tu son
K: B's Mart; Fivimart (cũ)|Fivimart

// vn_geo_019 (krillion_vn_dives.json)
# Kể tên một con đường hoặc đại lộ lớn nổi tiếng tại TP. Hồ Chí Minh ~ Tính các tuyến đường, đại lộ thật tại TP. Hồ Chí Minh
P: Đường Bùi Viện|bui vien; Đường Cách Mạng Tháng 8|cmt8|cach mang thang tam|cach mang thang 8; Đường Lê Lợi; Đường Nguyễn Huệ|nguyen hue; Đường Đồng Khởi|dong khoi
T: Đường Nam Kỳ Khởi Nghĩa|nam ky khoi nghia; Đại lộ Phạm Văn Đồng|pham van dong; Đại lộ Võ Văn Kiệt|vo van kiet
S: Xa lộ Hà Nội (Đường Võ Nguyên Giáp)|Xa lộ Hà Nội|Đường Võ Nguyên Giáp|vo nguyen giap; Đường Ba Tháng Hai|3 thang 2|duong 3 2|ba thang hai; Đường Cộng Hòa|cong hoa; Đường Hai Bà Trưng|hai ba trung; Đường Hoàng Văn Thụ|hoang van thu; Đường Lý Tự Trọng|ly tu trong; Đường Nguyễn Thị Minh Khai|nguyen thi minh khai; Đường Nguyễn Trãi|nguyen trai; Đường Nguyễn Văn Linh|nguyen van linh; Đường Pasteur|pasteur; Đường Trường Chinh|truong chinh; Đường Trần Hưng Đạo|tran hung dao; Đường Võ Thị Sáu|vo thi sau; Đường Điện Biên Phủ|dien bien phu
R: Đường Huỳnh Tấn Phát|huynh tan phat; Đường Hàm Nghi|ham nghi; Đường Kha Vạn Cân|kha van can; Đường Lê Duẩn|le duan; Đường Lũy Bán Bích|luy ban bich; Đường Phan Xích Long|phan xich long; Đường Quang Trung (Gò Vấp)|Đường Quang Trung|Gò Vấp|quang trung|quang trung go vap; Đường Tôn Đức Thắng|ton duc thang; Đường Xô Viết Nghệ Tĩnh|xo viet nghe tinh
D: Đường Calmette|calmette; Đường Hậu Giang|hau giang; Đường Ký Con|ky con; Đường Mạc Đĩnh Chi|mac dinh chi; Đường Yersin|yersin
K: Đường Alexandre de Rhodes|alexandre de rhodes; Đường Huyền Trân Công Chúa|huyen tran cong chua

// vn_pop_004 (krillion_vn_dives.json)
# Kể tên một ca sĩ hoặc rapper nổi tiếng của Việt Nam ~ Tính các nghệ sĩ solo hoạt động nổi bật tại Việt Nam (mọi dòng nhạc)
P: Hà Anh Tuấn; Hòa Minzy; Mỹ Tâm; Sơn Tùng M-TP|son tung; Đen Vâu
T: HIEUTHUHAI; Hoàng Thùy Linh; Soobin (Soobin Hoàng Sơn)|Soobin|Soobin Hoàng Sơn; Tùng Dương
S: Binz; Bích Phương; Bằng Kiều; Cẩm Ly; Hồ Ngọc Hà; Hồng Nhung; JustaTee; Karik; Lam Trường; Lệ Quyên; Mono; Mỹ Linh; Noo Phước Thịnh; Phan Mạnh Quỳnh; Phương Mỹ Chi; Rhymastic; Suboi; Thanh Lam; Trúc Nhân; Vũ.|thai vu; Wren Evans; tlinh; Đan Trường; Đàm Vĩnh Hưng; Đông Nhi
R: Bùi Anh Tuấn; Bùi Công Nam; Chế Linh; Hồ Quỳnh Hương; Khánh Ly; Low G; Lê Cát Trọng Lý; MCK|rpt mck; Ngọc Sơn; Phương Thanh; Quang Dũng; Trung Quân Idol|trung quan; Trần Thu Hà (Hà Trần)|Trần Thu Hà|Hà Trần; Văn Mai Hương; Ưng Hoàng Phúc
D: Kimmese; Nguyên Thảo; Ngọc Đại; Obito; Thái Thanh; Thắng (Ngọt)|Thắng|Ngọt|vu dinh trong thang; Thịnh Suy; Trường Vũ
K: Bạch Yến; Khánh Hà

// vn_spo_001 (krillion_vn_dives.json)
# Kể tên một cầu thủ bóng đá Việt Nam (nam hoặc nữ, xưa hoặc nay) ~ Tính các cầu thủ từng khoác áo Đội tuyển Quốc gia hoặc U23 Việt Nam
P: Lê Công Vinh; Nguyễn Công Phượng|cong phuong; Nguyễn Quang Hải|quang hai; Nguyễn Tiến Linh|tien linh; Đặng Văn Lâm|van lam
T: Huỳnh Như; Nguyễn Hoàng Đức|hoang duc; Nguyễn Xuân Son (Rafaelson)|Nguyễn Xuân Son|Rafaelson|xuan son; Đoàn Văn Hậu|van hau
S: Bùi Tiến Dũng (Thủ môn / Trung vệ)|Bùi Tiến Dũng|thu mon|trung ve; Lê Huỳnh Đức; Lương Xuân Trường|xuan truong; Nguyễn Filip|filip nguyen; Nguyễn Hồng Sơn|hong son; Nguyễn Tuấn Anh|tuan anh; Nguyễn Văn Quyết|van quyet; Nguyễn Văn Toàn|van toan; Phan Văn Đức|van duc; Phạm Tuấn Hải|tuan hai; Phạm Văn Quyến|van quyen; Quế Ngọc Hải; Đỗ Duy Mạnh|duy manh; Đỗ Hùng Dũng|hung dung
R: Khuất Văn Khang|van khang; Lê Tấn Tài; Nguyễn Anh Đức|anh duc; Nguyễn Minh Phương|minh phuong; Nguyễn Thị Thanh Nhã; Nguyễn Thị Tuyết Dung|tuyet dung; Nguyễn Trọng Hoàng|trong hoang; Nguyễn Vũ Phong|vu phong; Nguyễn Đình Bắc|dinh bac; Phạm Hải Yến|hai yen; Phạm Thành Lương|thanh luong; Trần Minh Vương|minh vuong; Trần Thị Kim Thanh|kim thanh
D: Dương Hồng Sơn; Nguyễn Hữu Thắng; Nguyễn Việt Thắng; Thạch Bảo Khanh; Trương Việt Hoàng; Trần Công Minh
K: Nguyễn Cao Cường; Nguyễn Thế Anh (Ba Đẻn)|Nguyễn Thế Anh|Ba Đẻn

// vn_geo_014 (krillion_vn_dives.json)
# Kể tên một sân bay (cảng hàng không) đang hoạt động tại Việt Nam ~ Tính cả cảng hàng không quốc tế và nội địa tại Việt Nam
P: Sân bay Cam Ranh|cam ranh; Sân bay Nội Bài|noi bai; Sân bay Phú Quốc|phu quoc; Sân bay Tân Sơn Nhất|tan son nhat; Sân bay Đà Nẵng|da nang
T: Sân bay Côn Đảo (Cỏ Ống)|Sân bay Côn Đảo|Cỏ Ống|con dao|con dao co ong; Sân bay Long Thành|long thanh; Sân bay Vân Đồn|van don
S: Sân bay Buôn Ma Thuột|buon ma thuot; Sân bay Cát Bi (Hải Phòng)|Sân bay Cát Bi|Hải Phòng|cat bi|cat bi hai phong; Sân bay Cần Thơ (Trà Nóc)|Sân bay Cần Thơ|Trà Nóc|can tho|can tho tra noc; Sân bay Liên Khương (Đà Lạt)|Sân bay Liên Khương|Đà Lạt|lien khuong|lien khuong da lat; Sân bay Phù Cát (Quy Nhơn)|Sân bay Phù Cát|Quy Nhơn|phu cat|phu cat quy nhon; Sân bay Phú Bài (Huế)|Sân bay Phú Bài|Huế|phu bai|phu bai hue; Sân bay Vinh|vinh
R: Sân bay Chu Lai|chu lai; Sân bay Pleiku|pleiku; Sân bay Thọ Xuân (Thanh Hóa)|Sân bay Thọ Xuân|Thanh Hóa|tho xuan|tho xuan thanh hoa; Sân bay Tuy Hòa|tuy hoa; Sân bay Điện Biên|dien bien; Sân bay Đồng Hới|dong hoi
D: Sân bay Cà Mau|ca mau; Sân bay Rạch Giá|rach gia
K: Sân bay Gia Bình|gia binh; Sân bay Phan Thiết|phan thiet

// vn_genz_001 (krillion_vn_dives.json)
# Kể tên một ca sĩ V-Pop thế hệ 8x–9x gắn liền với tuổi thơ 9x–Gen Z Việt Nam ~ Tính các ca sĩ solo nổi tiếng thời ITV, Zing MP3, Làn Sóng Xanh đến nay
P: Bích Phương; Noo Phước Thịnh; Soobin Hoàng Sơn|soobin; Sơn Tùng M-TP|son tung; Đông Nhi
T: Hòa Minzy; Ngô Kiến Huy|anh bap; Trúc Nhân
S: Bùi Anh Tuấn; Bảo Thy; Erik; Hoàng Thùy Linh; Hà Anh Tuấn; Hương Tràm; Hồ Quang Hiếu; Isaac; Khởi My; Min|min st319; Miu Lê; Phan Mạnh Quỳnh; Thùy Chi; Trung Quân Idol|trung quan; Văn Mai Hương; Đức Phúc; Ưng Hoàng Phúc
R: Bằng Kiều; Cao Thái Sơn; Chi Dân; Hoài Lâm; Hoàng Tôn; Khánh Phương; Khắc Việt; Lou Hoàng; Lê Bảo Bình; Only C; Phan Đinh Tùng; Tiên Tiên; Trịnh Thăng Bình
D: Châu Khải Phong; Minh Vương M4U|minh vuong; Nam Cường; Trịnh Đình Quang; Vũ Duy Khánh; Vương Anh Tú; Đinh Mạnh Ninh
K: Du Thiên; Hoa Vinh|vinh; Phạm Hồng Phước

// vn_geo_001 (krillion_vn_dives.json)
# Kể tên một tỉnh hoặc thành phố trực thuộc Trung ương của Việt Nam hiện nay (sau đợt sáp nhập năm 2025) ~ Tính theo danh mục chính thức 34 đơn vị hành chính cấp tỉnh từ tháng 7/2025
P: Cần Thơ; Hà Nội|thu do ha noi; Hải Phòng; TP. Hồ Chí Minh|tphcm|sai gon; Đà Nẵng
T: Cao Bằng; Cà Mau|dat mui ca mau; Lai Châu; Điện Biên
S: An Giang; Bắc Ninh; Huế|thua thien hue; Khánh Hòa; Lào Cai; Lâm Đồng; Nghệ An; Ninh Bình; Quảng Ninh; Thanh Hóa; Đồng Nai
R: Gia Lai; Hà Tĩnh; Lạng Sơn; Phú Thọ; Quảng Ngãi; Quảng Trị; Sơn La; Thái Nguyên; Tây Ninh; Đắk Lắk|dac lac
D: Hưng Yên; Vĩnh Long; Đồng Tháp
K: Tuyên Quang

// vn_life_001 (krillion_vn_dives.json)
# Kể tên một món đồ vật quen thuộc trong ngôi nhà Việt Nam thời bao cấp hoặc thập niên 1980–1990 ~ Tính đồ gia dụng, phương tiện, thiết bị sinh hoạt phổ biến giai đoạn 1975–1999
P: Phích nước Rạng Đông|phich nuoc|binh thuy; Quạt con cóc|quat dien co|quat tai voi; Tivi đen trắng|tivi; Xe đạp Phượng Hoàng / Thống Nhất|Xe đạp Phượng Hoàng|Thống Nhất|xe dap thong nhat|xe dap; Đèn dầu|den hoa ky
T: Bếp dầu; Bếp than tổ ong|bep than; Tủ lạnh Liên Xô (Saratov)|Tủ lạnh Liên Xô|Saratov; Đài cassette (Đài cát-xét)|Đài cassette|Đài cát-xét|cat xet|radio
S: Bàn là con gà (Bàn ủi than)|Bàn là con gà|Bàn ủi than; Chiếu cói; Chạn bát (Tủ chạn)|Chạn bát|Tủ chạn|gac mang ge; Cặp lồng (Cà mèn)|Cặp lồng|Cà mèn; Lồng bàn; Màn tuyn (Mùng)|Màn tuyn|Mùng; Máy khâu Con Bướm (Singer)|Máy khâu Con Bướm|Singer|may khau|may may; Mâm nhôm|mam dong; Nồi gang; Điếu cày; Đồng hồ quả lắc; Ấm tích|am tich u tra
R: Bình tích điện / Đèn măng sông|Bình tích điện|Đèn măng sông; Bộ bàn ghế salon gỗ nan|ghe salon go|ghe truong ky; Cân đồng hồ Nhơn Hòa|can nhon hoa; Cối xay bột bằng đá|coi da; Quạt nan; Sổ gạo / Tem phiếu|Sổ gạo|Tem phiếu; Điện thoại bàn quay số|dien thoai ban; Đầu máy video (Đầu băng từ)|Đầu máy video|Đầu băng từ|dau video|bang video; Ổn áp Lioa|on ap
D: Chõng tre; Chậu men Hải Phòng|chau sat trang men; Gáo dừa múc nước|gao dua; Khăn trải bàn nilon hoa|khan trai ban; Máy đánh chữ cơ|may danh chu; Rương gỗ (Hòm gỗ)|Rương gỗ|Hòm gỗ; Đèn bão
K: Bàn tính gảy|ban tinh; Tủ búp phê (Buffet)|Tủ búp phê|Buffet

// vn_lang_001 (krillion_vn_dives.json)
# Kể tên một thành ngữ hoặc tục ngữ tiếng Việt có nhắc đến tên một con vật ~ Phải là câu thành ngữ/tục ngữ phổ biến của người Việt, có chứa tên loài động vật
P: Chó treo mèo đậy; Con sâu làm rầu nồi canh|sau lam rau noi canh; Nước đổ đầu vịt; Đàn gảy tai trâu; Ếch ngồi đáy giếng
T: Cõng rắn cắn gà nhà; Cưỡi ngựa xem hoa; Mỡ để miệng mèo; Nuôi ong tay áo
S: Bắt cá hai tay; Bắt cóc bỏ đĩa; Cháy nhà ra mặt chuột; Châu chấu đá xe; Chó ngáp phải ruồi; Chậm như rùa; Con gà tức nhau tiếng gáy|ga tuc nhau tieng gay; Cá lớn nuốt cá bé; Gà cùng một mẹ chớ hoài đá nhau; Lên voi xuống chó; Mèo mù vớ cá rán; Mất bò mới lo làm chuồng; Rồng đến nhà tôm; Thả con săn sắt bắt con cá rô; Treo đầu dê bán thịt chó; Trâu buộc ghét trâu ăn; Đầu voi đuôi chuột
R: Châu chấu đá voi; Chó cắn áo rách; Cò bay thẳng cánh; Cò kè bớt một thêm hai; Cốc mò cò xơi; Hổ mọc thêm cánh; Khỏe như voi; Kiến tha lâu cũng đầy tổ; Mèo khen mèo dài đuôi; Ngựa non háu đá; Ngựa quen đường cũ; Thẳng như ruột ngựa; Ve sầu thoát xác; Đục nước béo cò
D: Bán bò tậu ễnh ương; Chuột chạy cùng sào; Chuột sa chĩnh gạo; Con kiến mà kiện củ khoai|kien ma kien cu khoai; Cà cuống chết đến đít còn cay; Cáo mượn oai hùm; Hổ phụ sinh hổ tử; Khẩu xà tâm Phật|khau phat tam xa
K: Cò gỗ mổ cò thật; Cú có gai|cu keu ma an

// thêm đáp án từ vn_food_033
# + Kể tên một món ăn đường phố Sài Gòn
P: Bánh mì Sài Gòn; Cà phê sữa đá Sài Gòn|ca phe sua da
T: Bạc xỉu
S: Bò né; Bún mắm; Bún thịt nướng; Cơm gà xối mỡ; Dimsum (Quận 5 / Chợ Lớn)|Dimsum|quan 5|cho lon; Xôi mặn; Ốc Sài Gòn (Ốc len xào dừa / Ốc mỡ xào tỏi)|Ốc Sài Gòn|oc len xao dua|oc mo xao toi
R: Bánh kẹp lá dứa; Bánh tiêu / Bánh bò kẹp bánh tiêu|Bánh tiêu|Bánh bò kẹp bánh tiêu|banh bo banh tieu; Bò lá lốt mỡ chài; Cháo trắng lá dứa Hàng Xanh|chao trang; Chè Hoa (Chè người Hoa Chợ Lớn)|Chè Hoa|Chè người Hoa Chợ Lớn|che nguoi hoa; Cà phê vợt; Cơm cháy kho quẹt; Lẩu cá kèo Bà Huyện Thanh Quan|lau ca keo; Nước sâm lạnh; Sữa tươi chiên
D: Bánh hẹ chiên; Bánh lá mơ nước cốt dừa; Bún kèn Sài Gòn|bun bo xao; Hủ tiếu hồ; Hủ tiếu sa tế nai|hu tieu sa te; Xôi cadé
K: Bánh mì phá lấu nướng; Chè hột gà trà

// thêm đáp án từ vn_food_034, vn_food_029
# + Kể tên một món đặc sản Đà Nẵng, Hội An hoặc Huế
P: Bánh bèo Huế; Mè xửng
T: Cà phê muối
S: Bánh bèo chén; Bánh tráng kẹp Đà Nẵng|banh trang kep; Bánh đập - Hến xào|hen xao; Chè xoa xoa hạt lựu; Chả bò Đà Nẵng|cha bo; Kem bơ Cô Vân (Chợ Bắc Mỹ An)|Kem bơ Cô Vân|Chợ Bắc Mỹ An|kem bo|bac my an; Nước Mót Hội An|nuoc mot; Ốc hút Đà Nẵng|oc hut; Bánh ram ít; Bánh ép Huế; Bún hến; Chè bắp Cồn Hến; Chè hạt sen Huế|che hat sen; Mắm ruốc Huế|mam ruoc
R: Bánh căn; Bánh dừa nướng; Bánh tráng Túy Loan|tuy loan; Bánh tổ Quảng Nam; Gà tre Đèo Le|ga deo le; Hoành thánh chiên Hội An|hoanh thanh chien; Ram cuốn cải; Bánh in Huế; Bánh phu thê Huế (Bánh xu xê)|Bánh phu thê Huế|Bánh xu xê; Chè đậu ván Huế; Chả tôm Huế; Hến xúc bánh tráng; Nem công chả phượng; Trà cung đình Huế; Tré Huế; Vả trộn (Gỏi vả)|Vả trộn|Gỏi vả
D: Bánh thuẫn; Cháo chờ (Cháo lươn xanh)|Cháo chờ|Cháo lươn xanh; Mắm cái (Mắm nêm Dì Cẩn)|Mắm cái|Mắm nêm Dì Cẩn; Phở sắn Quế Sơn; Bánh chưng Nhật Lệ; Bánh trái cây ngũ sắc (Bánh đậu xanh trái cây)|Bánh trái cây ngũ sắc|Bánh đậu xanh trái cây|banh trai cay; Bánh tét làng Chuồn; Bánh tổ Huế; Chè khoai tía; Mắm sò Lăng Cô
K: Bánh đậu xanh nhân thịt (Hội An)|Bánh đậu xanh nhân thịt|Hội An; Cá chuồn nướng / kho mít non|Cá chuồn nướng|kho mít non|ca chuon; Chè kê Huế; Cơm muối (Cơm cung đình)|Cơm muối|Cơm cung đình

// thêm đáp án từ vn_genz_008
# + Kể tên một chuỗi đồ ăn nhanh có ở Việt Nam
S: BBQ Chicken; Chicken Plus; Don Chicken; Gà Rán FKT; Otoke Chicken|otoke
R: BHC Chicken; Gà Rán CP|cp five star; Gà Rán Five Star|five star; Marrybrown; Nene Chicken; Papa's Chicken; Pepper Lunch; Pizza Express; Pizza Inn
D: ChiMax|chimax chicken; Chops; Gà Rán Pop; Kokoria; Kyochon; Oven Maru
K: Chuck's Burgers; Soul Burger

// thêm đáp án từ vn_genz_019, vn_genz_020
# + Kể tên một loại nước ngọt hoặc nước giải khát đóng chai bán ở Việt Nam
P: Milo|sua milo; Trà Xanh Không Độ|khong do
S: Coca-Cola Không Đường|coca zero|coca khong duong; Fanta Nho; Mirinda Soda Kem|soda kem|mirinda xanh; Pepsi Không Calo Vị Chanh|pepsi chanh|pepsi khong calo; Rồng Đỏ; Sting Vàng|sting nhan sam; Strongbow; Aquarius; Nước Yến Ngân Nhĩ Wonderfarm|nuoc yen ngan nhi|nuoc yen wonderfarm; Ovaltine; Revive Chanh Muối; Sữa Trái Cây Kun|sua kun; Sữa Đậu Nành Fami|fami; TH True Juice; Teppy (Nước Cam Có Tép)|Teppy|Nước Cam Có Tép; Trà Bí Đao Wonderfarm|tra bi dao|wonderfarm bi dao; Trà Sữa Kirin (Latte)|Trà Sữa Kirin|Latte|kirin latte
R: CC Lemon; Carabao; Coca-Cola Cherry|coca cherry; Coca-Cola Chất Xơ (Plus)|Coca-Cola Chất Xơ|Plus|coca plus|coca trang|coca chat xo; Compact; Lipovitan|lipo; Mirinda Xá Xị; Monster Mango Loco|mango loco; Monster Ultra (Trắng)|Monster Ultra|Trắng|monster trang; Pepsi Phúc Bồn Tử; Pepsi Vani Dâu; Samurai|nuoc tang luc samurai; C2 Trà Vải / Táo / Dưa Lưới|C2 Trà Vải|Táo|Dưa Lưới|c2 vai|c2 tao|c2 freeze; Good Mood|nuoc good mood; ICY (Đào / Nho / Chanh Muối)|ICY|nuoc icy|chanh muoi; Nước Dừa Cocoxim|cocoxim; Nước Gạo Rang Morning Rice|morning rice|nuoc gao rang; Nước Nha Đam Vfresh|vfresh; Powerade; Sữa Đậu Nành Number 1 Soya|number 1 soya|soya; Trà Xanh Matcha C2|c2 matcha
D: Chupa Chups Soda|chupa chups; Coca Nhật (Nắp Vặn)|Coca Nhật|Nắp Vặn; Hổ Vằn (Tiger Energy)|Hổ Vằn|Tiger Energy; Nước Khoáng Mặn Quang Hanh|quang hanh|nuoc khoang quang hanh; Sting Cà Phê; Nước Chanh Leo Wonderfarm|chanh leo wonderfarm; Nước Dừa Vietcoco|vietcoco; Nước Me Wonderfarm; Sữa Bắp Lif; Tea Break; Trà Sữa C2
K: Dr Pepper; Sá Xị Tribeco|tribeco; Nước Ép Trái Cây Malee|malee; Trà Xanh Nhật Bản Ito En|ito en

// thêm đáp án từ vn_food_028
# + Kể tên một món nhậu hoặc món ăn kèm bia ở Việt Nam
T: Đậu phụ lướt ván (Đậu rán tẩm hành)|Đậu phụ lướt ván|Đậu rán tẩm hành|dau luot van|dau tam hanh; ếch xào sả ớt / chiên bơ|ếch xào sả ớt|chiên bơ|ech chien bo
S: Bê tái chanh; Bò nướng tảng; Bạch tuộc nướng sa tế|bach tuoc nuong; Cá khô chỉ vàng nướng|ca chi vang; Cút lộn xào me; Gân bò trộn cóc; Hàu nướng mỡ hành; Khoai tây chiên; Khô cá lóc nướng / trộn xoài|Khô cá lóc nướng|trộn xoài|kho ca loc; Nghêu hấp sả|ngao hap sa; Nầm bò nướng (Vú dê nướng)|Nầm bò nướng|Vú dê nướng; Rau muống xào tỏi; Tai heo ngâm sả tắc; Tré trộn; Tôm hấp bia; Ốc hương nướng / rang muối|Ốc hương nướng|rang muối|oc huong
R: Cá kèo nướng muối ớt|ca keo nuong; Cá trứng chiên giòn|ca trung; Dồi sụn nướng; Giò tai / Chả sụn|Giò tai|Chả sụn; Gà nướng muối ớt; Khô gà lá chanh; Mề gà xào mướp / nướng|Mề gà xào mướp|nướng|me ga; Sò huyết rang me; Trâu gác bếp chấm chẩm chéo|trau gac bep; Tóp mỡ chiên mắm tỏi|top mo; Tôm sống mù tạt (Tôm sốt Thái)|Tôm sống mù tạt|Tôm sốt Thái
D: Dế mèn chiên giòn|de chien gion; Lưỡi vịt sapo / khìa|Lưỡi vịt sapo|khìa|luoi vit; Đuông dừa tắm mắm|duong dua
K: Cà cuống nướng; Sâu tre chiên giòn

// thêm đáp án từ vn_food_021
# + Kể tên một loại bánh mì kẹp hoặc nhân bánh mì ở Việt Nam
S: Bánh mì bò né|bo ne; Bánh mì chả lụa; Bánh mì thịt nướng Kebab (Doner Kebab VN)|Bánh mì thịt nướng Kebab|Doner Kebab VN|banh mi tho nhi ky|kebab
R: Bánh mì bơ tỏi; Bánh mì bột lọc; Bánh mì chay; Bánh mì chả bò; Bánh mì chấm sữa đặc; Bánh mì kem; Bánh mì khìa; Bánh mì phá lấu lòng bò
D: Bánh mì nhân bánh xèo / nem chua|Bánh mì nhân bánh xèo|nem chua|banh mi nem chua; Bánh mì thanh long; Bánh mì tinh than tre
K: Bánh mì hến; Bánh mì kẹp xôi

// thêm đáp án từ vn_genz_012
# + Kể tên một món đồ chơi hoặc trò giải trí tuổi thơ của 9x
P: Trốn tìm|nam muoi; Đá cầu
S: Bakugan; Bịt mắt bắt dê; Cờ caro; Cờ cá ngựa; Cờ tỷ phú; Kéo co; Rồng rắn lên mây; Đập hình|dap anh|dap the
R: Chiến cơ siêu hạng; Chơi đồ hàng; Gấp máy bay giấy|may bay giay; Tạt lon|da lon; Điện tử bốn nút|may dien tu 4 nut; Đánh khăng; Đấu sĩ LBX|mo hinh lbx
D: Bắn chun|ban day thun; Con quay gỗ (Đánh cù)|Con quay gỗ|Đánh cù|con cu|quay go danh cu|quay go; Cào cào lá dừa; Xoay bút|pen spinning; Đẩy gậy
K: Kèn lá chuối; Súng phốc (Ống thụt)|Súng phốc|Ống thụt

// thêm đáp án từ vn_genz_024
# + Kể tên một nữ ca sĩ Việt Nam
S: Khởi My; Miu Lê; Thủy Tiên; Vũ Cát Tường
R: Tiên Tiên
D: Hạnh Sino
K: Thái Hiền

// thêm đáp án từ vn_genz_009
# + Kể tên một ngày lễ hoặc ngày đặc biệt mà giới trẻ Việt Nam hay quan tâm
P: Ngày Giải phóng miền Nam (30/4)|Ngày Giải phóng miền Nam|thong nhat dat nuoc; Ngày Nhà giáo Việt Nam (20/11)|Ngày Nhà giáo Việt Nam
S: Cá tháng Tư (1/4)|Cá tháng Tư|ngay noi doi; Quốc tế Lao động (1/5)|Quốc tế Lao động; Ông Công Ông Táo (23 tháng Chạp)|Ông Công Ông Táo|23 tháng Chạp|ong tao
R: Lễ Thanh Minh|tet thanh minh; Ngày Báo chí Cách mạng Việt Nam (21/6)|Ngày Báo chí Cách mạng Việt Nam; Ngày Thành lập Quân đội Nhân dân (22/12)|Ngày Thành lập Quân đội Nhân dân; Ngày Thành lập Đoàn TNCS (26/3)|Ngày Thành lập Đoàn TNCS; Ngày Thương binh - Liệt sĩ (27/7)|Ngày Thương binh - Liệt sĩ; Ngày Thầy thuốc Việt Nam (27/2)|Ngày Thầy thuốc Việt Nam
D: Ngày Pháp luật Việt Nam (9/11)|Ngày Pháp luật Việt Nam; Ngày Văn hóa Việt Nam; Tết Hạ Nguyên (Rằm tháng 10)|Tết Hạ Nguyên|Rằm tháng 10|tet com moi|ha nguyen; Tết Trùng Cửu (9/9 âm lịch)|Tết Trùng Cửu|trung cuu|9 am lich
K: Ngày Quốc tế Hạnh phúc (20/3)|Ngày Quốc tế Hạnh phúc

// thêm đáp án từ vn_genz_023
# + Kể tên một nam ca sĩ Việt Nam
S: Hồ Quang Hiếu; Lam Trường|anh hai; Ngô Kiến Huy; Trung Quân Idol|trung quan; Tùng Dương; Vũ.|thai vu
R: Cao Thái Sơn; Châu Khải Phong; Nguyễn Hưng; Phan Đinh Tùng; Thanh Duy|thanh duy idol; Trọng Tấn; Tạ Minh Tâm; Wanbi Tuấn Anh
D: Dương Edward

// thêm đáp án từ vn_geo_013
# + Kể tên một con phố bắt đầu bằng chữ "Hàng" ở phố cổ Hà Nội
R: Hàng Khoai

// thêm đáp án từ vn_geo_012
# + Kể tên một con cầu nổi tiếng ở Việt Nam
S: Cầu Ba Son (Thủ Thiêm 2)|Cầu Ba Son|Thủ Thiêm 2
R: Cầu Chùa (Chùa Cầu Hội An)|Cầu Chùa|Chùa Cầu Hội An|chua chua cau hoi an; Cầu Hôn (Kiss Bridge Phú Quốc)|Cầu Hôn|Kiss Bridge Phú Quốc
D: Cầu Cổ Lũy; Cầu Thị Nại; Cầu Đăk Bla
K: Cầu Ghềnh; Cầu Pá Uôn

// thêm đáp án từ vn_genz_021, vn_life_013
# + Kể tên một tựa game online mà gen 8x, 9x Việt Nam từng chơi ở quán net
P: GTA Vice City|vice city|cuop duong pho
S: 3Q Củ Hành|cu hanh; BangBang; GTA San Andreas|san andreas|gta sa; Minecraft; PES (Pro Evolution Soccer)|PES|Pro Evolution Soccer|efootball; PUBG|playerunknowns battlegrounds; Roblox; Truy Kích; Valorant; Zing Speed; Bắn trứng khủng long (Dynomite)|Bắn trứng khủng long|Dynomite|ban trung; Pikachu (Kawai)|Pikachu|Kawai; Plants vs. Zombies; Đào vàng
R: Alien Shooter; Contra; Diablo II|diablo|diablo 2; Mega Man (Rockman)|Mega Man|Rockman; Need for Speed; Rồng Đen (Mortal Kombat)|Rồng Đen|Mortal Kombat; Stardew Valley; Thiên Long Bát Bộ|tlbb; Võ Lâm Chi Mộng; Warcraft III|warcraft 3|war 3; Đấu Trường Thú (Bloody Roar)|Đấu Trường Thú|Bloody Roar; Hiệp Khách Giang Hồ|hkgh; Khu Vườn Trên Mây|kvtm; Nông Trại Vui Vẻ|ntvv; Red Alert 2 (Báo động đỏ)|Red Alert 2|Báo động đỏ; Road Rash (Đua xe đánh nhau)|Road Rash|Đua xe đánh nhau; Tru Tiên
D: Thế Giới Hoàn Mỹ; Đắc Kỷ; Biệt Đội Thần Tốc (Sudden Attack)|Biệt Đội Thần Tốc|Sudden Attack; Cabal Online|cabal; GunZ; Phi Đội (Cao Bồi Không Gian)|Phi Đội|Cao Bồi Không Gian; TS Online; Đặc Nhiệm Anh Hùng (Special Force)|Đặc Nhiệm Anh Hùng|Special Force
K: Tiểu Bá Vương (GetAmped)|Tiểu Bá Vương|GetAmped; 7554; Thuận Thiên Kiếm

// thêm đáp án từ vn_his_011
# + Kể tên một người đỗ trạng nguyên trong lịch sử Việt Nam
S: Vũ Tuấn Chiêu
R: Lê Ích Mộc; Nguyễn Giản Thanh|trang me; Nguyễn Quốc Trinh; Trần Quốc Lặc; Đặng Công Chất
D: Hoàng Nghĩa Phú; Nguyễn Thiến; Nguyễn Đức Lượng; Ngô Miễn Thiệu; Phạm Trấn; Trần Tất Văn; Đỗ Tống
K: Lưu Thúc Kiệm; Trịnh Tuệ

// thêm đáp án từ vn_food_010
# + Kể tên một loại xôi
T: Xôi cốm
S: Xôi lạp xưởng
R: Xôi chè; Xôi sắn|xoi khoai mi; Xôi vị; Xôi đậu phộng nước cốt dừa
D: Xôi cadé; Xôi cá rô đồng; Xôi hoa đậu biếc; Xôi nén; Xôi trứng non lòng gà
K: Xôi lúa|xoi ngo ha noi; Xôi trám đen|xoi tram

// thêm đáp án từ vn_genz_018
# + Kể tên một bài hát của Sơn Tùng M-TP
S: Chúng Ta Của Tương Lai; There's No One At All
R: Bình Yên Nơi Đâu; Em Đừng Đi; Đừng Về Trễ
D: Cơn Mưa Ngang Qua Part 2|con mua ngang qua 2|mua ngang qua 2; Cơn Mưa Ngang Qua Part 3|con mua ngang qua 3|mua ngang qua 3; Lệ Anh Vẫn Rơi; Nắng Ấm Ngang Qua

// thêm đáp án từ vn_geo_009
# + Kể tên một hồ ở Việt Nam
S: Hồ T'Nưng|bien ho pleiku
R: Hồ Sơn La; Hồ Tà Đùng
D: Hồ Đan Kia - Suối Vàng|ho suoi vang|dan kia
K: Hồ Bản Viết; Hồ Cửa Đạt

// thêm đáp án từ vn_geo_008
# + Kể tên một di sản Việt Nam được UNESCO ghi danh (vật thể, phi vật thể, tư liệu hoặc khu dự trữ sinh quyển)
S: Tín ngưỡng thờ Mẫu Tam phủ|tho mau|hau dong
D: Lễ hội Vía Bà Chúa Xứ núi Sam|le hoi via ba chua xu|ba chua xu; Nghệ thuật làm gốm của người Chăm|gom cham|gom bau truc
K: Ma nhai tại danh thắng Ngũ Hành Sơn|ma nhai ngu hanh son|ma nhai; Những bản đúc nổi trên chín đỉnh đồng ở Hoàng cung Huế|cuu dinh hue|cuu dinh

// thêm đáp án từ vn_geo_007
# + Kể tên một con đèo ở Việt Nam
R: Đèo Mang Yang
D: Đèo Bắc Sum; Đèo Giàng; Đèo Thẩm Mã
K: Đèo Cón; Đèo Tà Pứa

// thêm đáp án từ vn_lang_007, vn_genz_033
# + Kể tên một từ lóng của gen Z Việt Nam
P: Chảnh|chanh choe; Gato (Ghen ăn tức ở)|Gato|Ghen ăn tức ở; Trẻ trâu; Xịn sò; Overthinking
T: Ra dẻ
S: Bánh cuốn (cuốn hút)|Bánh cuốn|cuốn hút; Bóc phốt; Bẻ lái (Quay xe)|Bẻ lái|Quay xe; Chém gió; Chốt đơn; Chữa lành; Cơm chó; Cẩu lương; Cờ đỏ (Red flag)|Cờ đỏ|Red flag; Hóng biến (Hóng hớt)|Hóng biến|Hóng hớt; Học tủ; Phèn; Sống ảo; Trà xanh (người thứ ba)|Trà xanh|người thứ ba; Tàu ngầm; Đỉnh nóc kịch trần|dinh noc; Cắm sừng; Ghosting (Bốc hơi)|Ghosting|Bốc hơi|ghost; Green flag|co xanh; Lật mặt; Mập mờ; Simp|simp lo; Trap boy / Trap girl|Trap boy|Trap girl; Tém tém lại|tem tem
R: Cày cuốc; Còn cái nịt; Dịu kha; Gánh còng lưng; Hết cứu; Khó chịu vô cùng; Lươn lẹo; Lặn mất tăm; Lốp trưởng (Lốp dự phòng)|Lốp trưởng|Lốp dự phòng; Over hợp; Tạch (Trượt)|Tạch|Trượt; Vô tri; Xịt keo|xit keo cung ngac; Bào (Cày / Làm việc cật lực)|Bào|lam viec cat luc; Cringe (Sượng trân)|Cringe|Sượng trân; Cục súc; Delulu (Ảo tưởng)|Delulu|Ảo tưởng; Dưa bở; Lỏ / Lỏd|Lỏd; Tầng mây; Xà lơ
D: Bật chế độ bay lên; Chấm hóng; Gẫy cánh; Tới bến; Ảo ma Canada|ao ma; Chê (Mạnh dạn chê)|Chê; Chằm cảm; Củ chuối; Khó ở; Rớt nài; Tới nái; Đắp chiếu
K: Bị chiếu mới|chieu moi; Lệch pha; Bùng binh (Mối quan hệ rối rắm)|Bùng binh|Mối quan hệ rối rắm; Cột sống (Cuộc sống)|Cột sống|Cuộc sống

// thêm đáp án từ vn_genz_034, vn_genz_011, vn_pop_012
# + Kể tên một YouTuber, streamer hoặc người sáng tạo nội dung Việt Nam
P: Khoai Lang Thang; Lê Tuấn Khang; Phạm Thoại; Võ Hà Linh|chien than review
T: Duy Thẩm; Dũng CT|truc tiep game
S: Ciin (Bùi Thảo Ly)|Ciin|Bùi Thảo Ly; FAPtv; Huỳnh Lập; Khiết Đan; Long Chun; Lê Bống; Tina Thảo Thi; Tun Phạm; Tín Nguyễn; Đào Lê Phương Hoa; Ẩm Thực Mẹ Làm; 1977 Vlog; Khánh Vy; Lâm Vlog; NTN Vlogs|nguyen thanh nam; JVevermind
R: Bé Duy TikTok|be duy; Chú Ba Duy|ba duy; Chị Ca Nô (Lê Nhân)|Chị Ca Nô|Lê Nhân; Chị Phiến; Cô Gái Có Râu; Cương Quàng (Xuanpac)|Cương Quàng|Xuanpac; Gon Pink; Lê Dương Bảo Lâm; Phê Phim; Trần Thanh Tâm; W2W (W2W Cartoon / Movie)|W2W|w2w cartoon|movie; Welax; Đức Anh Phạm; AS Mobile; Levi; Nam Blue; Nhism; Rambo|rambo vn; Rip113; Sang Vlog; SofM; Vật Vờ Studio|vinh vat vo; An Nguy; BLV Anh Quân; Dinology; Dưa Leo; Huyme; Hội Đồng Cừu; Ninh Tito; Toàn Shinoda; Trung Bảo / Spiderum|Trung Bảo|Spiderum; Tuyền Văn Hóa; Vietcetera; Vũ Cát Tường / Jenny Huỳnh|Vũ Cát Tường|Jenny Huỳnh; Vũ Dino
D: Gia Đình Truyền Hình; Mỡ Mỡ / Cô Ba Bình Dương|Mỡ Mỡ|Cô Ba Bình Dương; Thủng Long Family; Trắng TV; Vanh Leg; Vinh Gấu; Ông Chú Polar; Bí Mật Underground|giang dam; Dev Nguyễn; FunkyM; Phê Game; Tú Sena|sena; Châu Muối; Củ Tỏi; Duy Nến; Kiên Review; Mèo Simmy; Ribi Sachi
K: Hùng Bá Vua Tiền Tệ|hung ba; Vĩnh Thích Ăn Ngon; Bằng Cổ Tay|24k right; Thầy Beo U40; Sử Lược / Việt Sử Kiêu Hùng|Sử Lược|Việt Sử Kiêu Hùng; Tinker / Thiện Khiêm|Tinker|Thiện Khiêm

// thêm đáp án từ vn_cul_006
# + Kể tên một trò chơi dân gian Việt Nam
R: Bịt mắt đập niêu; Chi chi chành chành; Nhảy sạp; Tạt lon (Chọi lon)|Tạt lon|Chọi lon; Đi cầu kiều; Đánh đu; Đẩy gậy
D: Bắt trạch trong chum; Chọi cỏ gà|da ga co; Ném pao; Trồng nụ trồng hoa
K: Thổi cơm thi

// thêm đáp án từ vn_food_005
# + Kể tên một loại trái cây được trồng phổ biến ở Việt Nam
S: Quả bơ|bo sap; Vải thiều
R: Hồng giòn|qua hong; Mãng cầu xiêm; Quả nhót|nhot; Quả sấu; Quả thị
D: Dâu da đất|dau ha chau; Quả chà là|cha la; Quả mây|trai may; Quả thanh trà
K: Quả bứa

// thêm đáp án từ vn_genz_010, vn_pop_003
# + Kể tên một gameshow hoặc chương trình truyền hình thực tế Việt Nam
S: Em Xinh Say Hi; Shark Tank Việt Nam (Thương vụ bạc tỷ)|Shark Tank Việt Nam|Thương vụ bạc tỷ|shark tank
R: Bố Ơi! Mình Đi Đâu Thế?; Giai Điệu Tự Hào; Hành Trình Rực Rỡ; Sao Mai Điểm Hẹn; The Face Vietnam|guong mat thuong hieu; The Remix|hoa am anh sang|am anh sang; Vietnam's Got Talent|tim kiem tai nang viet nam; Giọng ải giọng ai; Vua tiếng Việt; Ở nhà chủ nhật
D: Cặp Đôi Hoàn Hảo; Gia Đình Haha; Nhân Tố Bí Ẩn|x factor vietnam; Tuyệt Đỉnh Song Ca; Tân Binh Toàn Năng; Bảy sắc cầu vồng; Hành trình văn hóa; Lục lạc vàng; Tam sao thất bản
K: Chuyện nhỏ; Nốt nhạc vui

// thêm đáp án từ vn_geo_005
# + Kể tên một hòn đảo hoặc quần đảo của Việt Nam
S: Đảo Tuần Châu
R: Đảo Hải Tặc|quan dao hai tac
D: Đảo Hòn Cau; Đảo Long Châu

// thêm đáp án từ vn_genz_032
# + Kể tên một trào lưu mạng xã hội hoặc thử thách từng gây sốt ở Việt Nam
P: Trend bánh đồng xu phô mai|banh dong xu|banh dong xu pho mai; Trend trà chanh giã tay|tra chanh gia tay; Trend xé túi mù (Blind Box)|Trend xé túi mù|Blind Box|xe tui mu|tui mu; Điệu nhảy See Tình|nhay see tinh|see tinh
T: Trend chơi Pickleball|pickleball|choi pickleball; Trend cà phê muối|ca phe muoi; Trend lạp xưởng nướng đá|lap xuong nuong da; Trend trà mãng cầu|tra mang cau
S: Trend GRWM (Get Ready With Me)|Trend GRWM|Get Ready With Me|grwm; Trend POV (Đóng vai tình huống)|Trend POV|Đóng vai tình huống; Trend biến hình cổ phục Việt|bien hinh co phuc|co phuc; Trend chụp ảnh Photobooth|photobooth|chup anh han quoc; Trend chữa lành / Đi Đà Lạt|Trend chữa lành|Đi Đà Lạt|chua lanh|di da lat chua lanh; Trend mì tôm thanh long|mi tom thanh long; Trend nhảy Hai Phút Hơn|hai phut hon; Trend nhảy trên nền nhạc Vinahouse|nhay vinahouse; Trend review quán ăn / Chiến thần review|Trend review quán ăn|Chiến thần review|review quan an|review do an; Trend săn sale livestream / Mega Live|Trend săn sale livestream|Mega Live|san sale|livestream ban hang; Trend ăn sập / Food tour Hải Phòng|Trend ăn sập|Food tour Hải Phòng|food tour; Trend đu concert Anh Trai|du concert|concert anh trai; Trend đố vui đường phố / Phỏng vấn nhanh|Trend đố vui đường phố|Phỏng vấn nhanh|phong van duong pho|do vui duong pho
R: Trend ASMR ăn uống / dọn dẹp|Trend ASMR ăn uống|dọn dẹp|asmr; Trend OOTD (Outfit of the Day)|Trend OOTD|Outfit of the Day|ootd; Trend bánh mì thanh long|banh mi thanh long; Trend cà phê bọt biển (Dalgona)|Trend cà phê bọt biển|Dalgona|ca phe bot bien; Trend cắm trại / Glamping|Trend cắm trại|Glamping|cam trai; Trend ghép mặt AI / Bộ lọc hoạt hình|Trend ghép mặt AI|Bộ lọc hoạt hình|bo loc ai|ghep mat ai; Trend gỏi gà măng cụt|goi ga mang cut; Trend test nhân phẩm / Mở bát|Trend test nhân phẩm|Mở bát|test nhan pham; Trend trà sữa đất nung|tra sua dat nung; Trend tự làm hoa kẽm nhung|hoa kem nhung|kem nhung; Trend uống Matcha Latte tự pha|matcha latte; Trend đi làm 8 tiếng / Văn phòng|Trend đi làm 8 tiếng|Văn phòng|di lam van phong
D: Trend bánh custard / bánh phô mai sữa nướng|Trend bánh custard|bánh phô mai sữa nướng; Trend bóc phốt / Kể chuyện drama|Trend bóc phốt|Kể chuyện drama|boc phot; Trend khoe góc học tập / Desk setup|Trend khoe góc học tập|Desk setup|goc hoc tap; Trend làm bánh mì phô mai tan chảy|banh mi pho mai tan chay; Trend nấu ăn cho người yêu / mang cơm đi làm|Trend nấu ăn cho người yêu|mang cơm đi làm; Trend thử thách 24 giờ|thu thach 24h|24 gio
K: Trend nhảy điệu Bạch Nguyệt Quang / Nốt Chu Sa|Trend nhảy điệu Bạch Nguyệt Quang|Nốt Chu Sa|bach nguyet quang; Trend ăn hột vịt lộn nướng muối ớt / cút lộn xào me|Trend ăn hột vịt lộn nướng muối ớt|cút lộn xào me

// thêm đáp án từ vn_lit_004
# + Kể tên một truyện cổ tích hoặc truyền thuyết Việt Nam
T: Sự tích Bánh chưng bánh dày|banh chung banh day
S: An Dương Vương và Mị Châu - Trọng Thủy|mi chau trong thuy|no than; Em bé thông minh; Trạng Quỳnh; Ếch ngồi đáy giếng
R: Lấy vợ cóc; Lợn cưới áo mới; Sự tích hoa mào gà; Tam đại con gà; Treo biển; Đẽo cày giữa đường
D: Bác Ba Phi|truyen bac ba phi; Chàng Ngốc học khôn; Sự tích chim bìm bịp; Sự tích con thạch sùng|thach sung; Sự tích cây nêu ngày Tết|cay neu ngay tet; Sự tích núi Bà Đen
K: Chàng Lía; Sự tích sông Tô Lịch

// thêm đáp án từ vn_genz_007, vn_lit_007, vn_genz_005
# + Kể tên một bộ phim hoạt hình hoặc truyện tranh tuổi thơ của 8x, 9x
P: Oggy và Những Chú Gián Tinh Nghịch|oggy; Kính vạn hoa
T: Gravity Falls|thi tran bi an; Hãy Đợi Đấy|nu pogodi; Phineas and Ferb|phineas va ferb; Dế Mèn phiêu lưu ký; Long Thần Tướng; Tý Quậy; Ô Long Viện
S: Adventure Time|gio phieu luu; Avatar: The Last Airbender|avatar tiet khi su cuoi cung; Bố Đầu Nhỏ Con Đầu To; Chú Chó Nhút Nhát|courage the cowardly dog; Cuộc Phiêu Lưu Của Tam Mao|tam mao; Larva|au trung tinh nghich; Na Tra Truyền Kỳ|na tra; Pororo|chim canh cut pororo; Pucca; Scooby-Doo; Shaun the Sheep|chu cuu thong minh; SpongeBob SquarePants|chu be bot bien; The Powerpuff Girls|nhung co gai sieu nhan; Báo Hoa Học Trò|hoa hoc tro|hoc tro; Báo Mực Tím|muc tim; Báo Nhi Đồng|nhi dong; Jindo (Đường dẫn đến khung thành)|Jindo|Đường dẫn đến khung thành|itto|dan den khung thanh; Truyện cổ tích Việt Nam (Tranh truyện)|Truyện cổ tích Việt Nam|Tranh truyện|truyen co tich; Trạng Quỷnh; Đất rừng phương Nam; Attack on Titan|dai chien titan|shingeki no kyojin; Bleach|su mang than chet; Death Note|quyen so thien menh; Jujutsu Kaisen|chu thuat hoi chien; One-Punch Man; Solo Leveling|toi thang cap mot minh; Thanh Gươm Diệt Quỷ|kimetsu no yaiba|demon slayer; Tí Quậy
R: CatDog|cho meo; Chiến Cơ Siêu Hạng; Gia Đình Simpson|the simpsons; Những Cuộc Phiêu Lưu Của Tintin|tintin; Ninja Rùa|teenage mutant ninja turtles|tmnt; The Fairly OddParents|cha me do dau phep thuat; Thế Giới Kỳ Diệu Của Gumball|gumball; Đấu Sĩ LBX; Báo Thiếu niên Tiền phong; Cậu bé rồng; Cửa sổ tâm hồn (Hạt giống tâm hồn)|Cửa sổ tâm hồn|Hạt giống tâm hồn; Dấu ấn Rồng thiêng; Góc sân và khoảng trời; Hiệp sĩ giấy; Học sinh chân kinh; Ninja Loạn Thị; Nữ hoàng Ai Cập; Tuổi thơ dữ dội; Tủ sách Tuổi Hoa; Doraemon Học Toán; Fairy Tail|hoi phap su; Fullmetal Alchemist|cang gia kim thuat su; JoJo's Bizarre Adventure|jojo; Kim Chi và Củ Cải|kim chi cu cai; Lớp Học Ám Sát|assassination classroom; Mob Psycho 100; My Hero Academia|hoc vien sieu anh hung; The Promised Neverland|mien dat hua; Tokyo Ghoul|nga quy vung tokyo
D: Dino Squad|biet doi khung long; Foster's Home for Imaginary Friends|nha cua foster; Little Bear|gau con; My Life as a Teenage Robot|jenny|co gai robot; Sinbad|cuoc phieu luu cua sinbad; Yin Yang Yo!; Bad Luck (Nguyễn Huỳnh Bảo Châu)|Bad Luck|Nguyễn Huỳnh Bảo Châu; Báo Họa Mi; Siêu nhân Mami; Tạp chí Truyện tranh Trẻ; Đội thiếu niên du kích Đình Bảng; Baki|baki the grappler; Berserk; Bắc Kiếm Giang Hồ|legend of the northern blade; Charlotte; Ichigo 100%; Kengan Ashura; Monster; Phong Thần Ký; Sát Đạo Hành Giả; Uzumaki
K: Angelina Ballerina; Nữ Oa Vá Trời; Cô Tiên Xanh; Địa Ngục Môn; Huyền Thoại Kurosawa|saikyou densetsu kurosawa; Midori Days|midori no hibi

// thêm đáp án từ vn_food_004
# + Kể tên một món chè
S: Chè dưỡng nhan
R: Chè mè đen|chi ma phu; Chè nhãn nhục; Chè sắn nóng; Chè thưng
D: Chè bơ|che bo da lat; Chè bột báng; Chè củ mài; Chè hoa cau; Chè kê; Chè xoa xoa hạt lựu
K: Chè bà cốt; Chè lục tàu xá

// thêm đáp án từ vn_genz_004, vn_pop_006
# + Kể tên một nhóm nhạc hoặc ban nhạc Việt Nam
S: 1088|nhom 1088; H.A.T|nhom hat; M4U|nhom m4u; SGO48
R: AXN; GMC; LIME; La Thăng; Năm Dòng Kẻ|5 dong ke; Tam Ca Áo Trắng; Weboys; B.O.F; Bánh Mì / Quái Vật Tí Hon|Quái Vật Tí Hon; Lunas; M.O.P / MOPIUS|M.O.P|MOPIUS; Oringchains; Thủy Triều Đỏ
D: 7UPPERCUTS; Lộn Xộn Band|lon xon; Mèow Lạc; The Cassette; The Flob; Unlimited; Bụi Gió; Cá Chép; FBO; Gác Mái; Màu Nước; Techno; Tik Tik Tak
K: Chuột Sấm Sét; Giấy Gấp; Da Vàng; Phượng Hoàng (thập niên 70)|Phượng Hoàng|thập niên 70|ban nhac phuong hoang

// thêm đáp án từ vn_geo_004
# + Kể tên một ngọn núi hoặc đỉnh núi ở Việt Nam
S: Núi Chứa Chan
R: Núi Bidoup|bi dup
D: Núi Hồng Lĩnh; Núi Nhạn; Núi Phia Oắc; Núi Tà Chì Nhù; Núi Đá Bia|thach bi son
K: Khăng Su Văn|phan lien san; Núi Nam Kang Ho Tao

// thêm đáp án từ vn_cul_004
# + Kể tên một nhạc cụ dân tộc Việt Nam
S: Trống cơm; Trống đồng; Đàn tỳ bà|ty ba
R: Song loan|song lang; Trống chầu|trong de; Đàn tứ|dan doan
D: Trống ghi năng|ginang|ghi nang; Đàn gáo; Đàn hồ
K: Đàn Bro

// thêm đáp án từ vn_life_003
# + Kể tên một món ăn vặt của học sinh trước cổng trường
P: Trà sữa trân châu
T: Kem ống / Kem mút|Kem ống|Kem mút; Kẹo C (Kẹo trái tim)|Kẹo C|Kẹo trái tim; Mì tôm trẻ em (Mì gấu đỏ / Mì sống)|Mì tôm trẻ em|mi song|mi gau do; Ô mai dây (Xí muội)|Ô mai dây|Xí muội
S: Bánh đồng xu / Bánh kẹp|Bánh đồng xu|Bánh kẹp; Kẹo chỉ; Siro đá bào|da bao; Thạch dừa (Rau câu)|Thạch dừa|Rau câu; Trứng cút nướng; Xôi gói lá chuối|xoi sang
R: Bong bóng xà phòng; Bánh cam; Bánh gấu nhân kem; Bánh tiêu; Bánh ống lá dứa; Bỏng ngô / Bỏng gạo|Bỏng ngô|Bỏng gạo; Chong chóng giấy|chong chong; Con quay Beyblade|beyblade|con quay|quay beyblade|quay; Slime (Chất nhờn ma quái)|Slime|Chất nhờn ma quái; Thẻ bài Yugioh / Pokemon|Thẻ bài Yugioh|Pokemon
D: Cơm cháy chà bông túi nhỏ; Kẹo ngậm nổ (Kẹo nổ)|Kẹo ngậm nổ|Kẹo nổ; Kẹo sáp; Mực rim / Khô bò miếng đỏ|Mực rim|Khô bò miếng đỏ|kho bo do|thit ho; Sách tô màu / Truyện tranh cũ|Sách tô màu|Truyện tranh cũ|truyen tranh; Vòng quay kẹo (Quay số trúng thưởng)|Vòng quay kẹo|Quay số trúng thưởng|quay so trung keo
K: Bánh mì chấm sữa đặc; Kẹo thổi bong bóng (Kẹo sáo)|Kẹo thổi bong bóng|Kẹo sáo

// thêm đáp án từ vn_his_003
# + Kể tên một danh tướng hoặc anh hùng chống ngoại xâm của Việt Nam
S: Trần Quốc Toản; Võ Thị Sáu
R: Bế Văn Đàn; Hoàng Diệu; Nguyễn Hữu Cảnh; Nguyễn Tri Phương; Nguyễn Viết Xuân; Phan Đình Giót; Tô Vĩnh Diện; Đinh Liệt
D: Lý Đạo Thành; Nguyễn Thiện Thuật; Đinh Công Tráng
K: Nguyễn Biểu; Đặng Tất

// thêm đáp án từ vn_geo_003
# + Kể tên một con sông ở Việt Nam
R: Sông Côn
D: Sông Chu
K: Sông Krông Ana

// thêm đáp án từ vn_biz_002
# + Kể tên một ngân hàng ở Việt Nam
R: PVcomBank; VietBank

// thêm đáp án từ vn_nat_002
# + Kể tên một loại rau thơm hoặc rau gia vị của người Việt
P: Gừng; Tỏi; Ớt
S: Hành tím; Hạt tiêu|tieu den|tieu xanh; Nghệ|cu nghe; Riềng|cu rieng
R: Hoa hồi|dai hoi; Kiệu; Ngải cứu; Quế|vo que; Rau cần nước; Thảo quả; Tỏi tây (Hành boa rô)|Tỏi tây|Hành boa rô; Xương sông
D: Củ nén (Hành tăm)|Củ nén|Hành tăm; Lá cách; Lá mắc mật|mac mat; Rau húng cây
K: Củ địa liền|dia lien

// thêm đáp án từ vn_lit_002
# + Kể tên một nhà văn hoặc nhà thơ Việt Nam
S: Nguyễn Trãi
R: Anh Đức; Hoàng Phủ Ngọc Tường; Lê Minh Khuê; Nguyễn Khoa Điềm; Nguyễn Quang Sáng; Nguyễn Thi; Nguyễn Thành Long
D: Thanh Tịnh
K: Bình Nguyên Lộc; Vũ Đình Liên

// thêm đáp án từ vn_pop_002
# + Kể tên một bộ phim truyền hình Việt Nam khiến khán giả bàn tán
P: Kính vạn hoa
T: Cây táo nở hoa|tao no hoa; Cổng mặt trời
S: 11 tháng 5 ngày; Cuộc đời vẫn đẹp sao; Cô gái xấu xí; Gia đình mình vui bất thình lình; Gió qua miền tối sáng; Tiếng sét trong mưa|set trong mua
R: Biệt động Sài Gòn; Của để dành; Gia đình phép thuật; Ngôi nhà hạnh phúc (bản Việt)|Ngôi nhà hạnh phúc|bản Việt; Người đẹp Tây Đô; Vừa đi vừa khóc; Đi giữa trời rực rỡ; Đồng tiền xương máu; Độc đạo; Đội đặc nhiệm nhà C21
D: Bí mật Tam giác vàng; Dưới bóng cây hạnh phúc; Lập trình cho trái tim; Những người sống bên tôi; Sóng ở đáy sông
K: Bánh đúc có xương; Vị tướng tình báo và hai bà vợ

// thêm đáp án từ vn_food_002
# + Kể tên một loại bánh truyền thống của Việt Nam
S: Bánh rán
R: Bánh cống|banh cong soc trang; Bánh phu thê Đình Bảng|banh su se; Bánh đập
D: Bánh chưng gù; Bánh kẹp cuốn; Bánh đa kê
K: Bánh coóc mò|banh coc mo; Bánh phu thê lá dừa|banh tet la cam

// thêm đáp án từ vn_cul_002
# + Kể tên một lễ hội hoặc ngày Tết truyền thống ở Việt Nam
S: Lễ hội Chùa Bái Đính|bai dinh; Lễ hội Đua voi Bản Đôn|dua voi tay nguyen
R: Lễ hội Chử Đồng Tử; Lễ hội Gò Đống Đa; Lễ hội Khao lề thế lính Hoàng Sa; Lễ hội Sene Dolta; Lễ hội Tháp Bà Ponagar; Lễ hội Đền Gióng Sóc Sơn|den soc
D: Lễ hội Chùa Keo; Lễ hội Chợ Viềng; Lễ hội Ném còn; Lễ hội Quán Thế Âm (Ngũ Hành Sơn)|Lễ hội Quán Thế Âm|Ngũ Hành Sơn; Lễ hội Đền Cuông; Lễ hội Đền Cờn
K: Lễ hội Nhảy lửa của người Pà Thẻn|nhay lua pa then; Lễ hội Tịch điền Đọi Sơn

// thêm đáp án từ vn_life_020
# + Kể tên một mẫu xe máy phổ biến ở Việt Nam
T: Honda Super Cub|xe cup
R: Honda 67|xe 67; Honda Dylan|dylan; Honda Win 100|win 100|xe win; Suzuki Sport (Xì po)|Suzuki Sport|Xì po; Yamaha Mio
D: Babeta / Mobylette|Babeta|Mobylette; Honda Chaly|chaly; Honda PS; Honda SCR; Simson (Xe Kích)|Simson|Xe Kích; Yamaha Yaz (Cá mập)|Yamaha Yaz|Cá mập
K: Honda Bonus / Rebel|Honda Bonus|Rebel; Minsk (Xe Min khờ)|Minsk|Xe Min khờ

// thêm đáp án từ vn_edu_001
# + Kể tên một trường THPT chuyên hoặc trường cấp 3 nổi tiếng ở Việt Nam
T: THPT Chuyên Khoa học Tự nhiên (ĐHKHTN)|THPT Chuyên Khoa học Tự nhiên|ĐHKHTN|chuyen khtn|hsgs|khoa hoc tu nhien dhkhtn|khoa hoc tu nhien
S: THPT Chuyên Hùng Vương (Phú Thọ / Gia Lai)|THPT Chuyên Hùng Vương|hung vuong|phu tho|hung vuong phu tho gia lai; THPT Chuyên Lam Sơn (Thanh Hóa)|THPT Chuyên Lam Sơn|Thanh Hóa|lam son|lam son thanh hoa; THPT Chuyên Nguyễn Huệ (Hà Nội)|THPT Chuyên Nguyễn Huệ|Hà Nội|nguyen hue|nguyen hue ha noi; THPT Chuyên Phan Bội Châu (Nghệ An)|THPT Chuyên Phan Bội Châu|Nghệ An|phan boi chau|phan boi chau nghe an
R: THPT Chuyên Lương Văn Tụy (Ninh Bình)|THPT Chuyên Lương Văn Tụy|Ninh Bình|luong van tuy|luong van tuy ninh binh; THPT Chuyên Nguyễn Bỉnh Khiêm (Quảng Nam)|THPT Chuyên Nguyễn Bỉnh Khiêm|Quảng Nam|nguyen binh khiem|nguyen binh khiem quang nam; THPT Chuyên Nguyễn Trãi (Hải Dương)|THPT Chuyên Nguyễn Trãi|Hải Dương|nguyen trai hai duong|nguyen trai; THPT Chuyên Thăng Long (Đà Lạt)|THPT Chuyên Thăng Long|Đà Lạt|thang long da lat|thang long; THPT Chuyên Võ Nguyên Giáp (Quảng Bình)|THPT Chuyên Võ Nguyên Giáp|Quảng Bình|vo nguyen giap|vo nguyen giap quang binh
D: THPT Chuyên Biên Hòa (Hà Nam)|THPT Chuyên Biên Hòa|Hà Nam|bien hoa ha nam|bien hoa; THPT Chuyên Bảo Lộc|bao loc; THPT Chuyên Bắc Giang|chuyen bac giang|bac giang; THPT Chuyên Hoàng Văn Thụ (Hòa Bình)|THPT Chuyên Hoàng Văn Thụ|Hòa Bình|hoang van thu|hoang van thu hoa binh; THPT Chuyên Nguyễn Quang Diêu (Đồng Tháp)|THPT Chuyên Nguyễn Quang Diêu|Đồng Tháp|nguyen quang dieu|nguyen quang dieu dong thap; THPT Chuyên Thoại Ngọc Hầu (An Giang)|THPT Chuyên Thoại Ngọc Hầu|An Giang|thoai ngoc hau|thoai ngoc hau an giang
K: THPT Chuyên Khoa học Xã hội và Nhân văn|chuyen nhan van|khoa hoc xa hoi va nhan van; THPT Chuyên Nguyễn Tất Thành (Yên Bái / Kon Tum)|THPT Chuyên Nguyễn Tất Thành|nguyen tat thanh|yen bai|kon tum|nguyen tat thanh yen bai kon tum

// thêm đáp án từ vn_biz_008
# + Kể tên một thương hiệu thời trang hoặc giày dép Việt Nam (local brand)
P: Cocoon (Mỹ phẩm thuần chay)|Cocoon|Mỹ phẩm thuần chay
T: Yody
S: Bita's; Cỏ Mềm Homelab|co mem; May 10; NEM Fashion; Sao Thái Dương
R: 5TheWay; Bobui; Chic-Land; ClownZ; Dottie; Fancì Club; K&K Fashion; LSOUL (L Seoul)|LSOUL|L Seoul; Lemonade; Marc Fashion; Ofélia; Swe; Thorakao
D: Bông Bạch Tuyết; Khatoco; Lana (Mỹ phẩm Lana)|Lana|Mỹ phẩm Lana; Nhà Bè (NBC)|Nhà Bè|NBC|may nha be
K: Curnon (Đồng hồ)|Curnon|Đồng hồ; M.O.I Cosmetics

// thêm đáp án từ vn_nat_001
# + Kể tên một loài động vật quý hiếm có ở Việt Nam
S: Công xanh (Công lục)|Công xanh|Công lục|chim cong; Cầy hương; Hươu sao; Hồng hoàng (Phượng hoàng đất)|Hồng hoàng|Phượng hoàng đất; Khỉ đuôi dài; Rắn hổ mang chúa|ho mang chua
R: Báo gấm; Bò biển (Dugong Phú Quốc)|Bò biển|Dugong Phú Quốc|dugong; Culi nhỏ (Cu li)|Culi nhỏ|Cu li; Cá heo Irrawaddy|ca heo nuoc ngot; Rùa biển (Vích / Đồi mồi)|Rùa biển|vich|doi moi; Sói đỏ (Chó sói lửa)|Sói đỏ|Chó sói lửa; Voọc ngũ sắc
D: Cá hô; Cá tra dầu; Cầy vằn Bắc; Sơn dương
K: Thằn lằn cá sấu Việt Nam|than lan ca sau; Ếch cây Helen

// thêm đáp án từ vn_genz_029, vn_pop_001
# + Kể tên một bộ phim điện ảnh Việt Nam
T: Cua Lại Vợ Bầu; Đào, Phở và Piano
S: Bộ Tứ Báo Thủ; Em Là Bà Nội Của Anh; Linh Miêu: Quỷ Nhập Tràng|linh mieu; Lật Mặt 6: Tấm Vé Định Mệnh|lat mat 6; Lật Mặt: 48H|lat mat 5; Ma Da|phim ma da; Nhà Gia Tiên; Nụ Hôn Bạc Tỷ; Siêu Lừa Gặp Siêu Lầy; Đèn Âm Hồn; Em và Trịnh
R: Bỗng Dưng Trúng Số (phim rạp gây sốt VN)|Bỗng Dưng Trúng Số|phim rạp gây sốt VN; Chàng Trai Năm Ấy; Chị Chị Em Em; Người Bất Tử; Để Mai Tính; Mùi cỏ cháy; Thám tử Kiên
D: Bên Trong Vỏ Kén Vàng; Scandal: Bí Mật Thảm Đỏ; Thiên Mệnh Anh Hùng; Tro Tàn Rực Rỡ; Trăng nơi đáy giếng; Đập cánh giữa không trung
K: Chuyện Của Pao; Cù Lao Xác Sống; Cha cõng con; Vị (Taste)|Vị|Taste|phim vi

// thêm đáp án từ vn_lit_001
# + Kể tên một tác phẩm văn học Việt Nam
T: Người lái đò sông Đà; Sóng (Xuân Quỳnh)|Sóng
S: Bình Ngô đại cáo; Chiếc lược ngà; Chữ người tử tù; Hịch tướng sĩ; Hồn Trương Ba, da hàng thịt; Làng (Kim Lân)|Làng|Kim Lân; Lặng lẽ Sa Pa; Nam quốc sơn hà; Tuyên ngôn Độc lập; Tây Tiến; Việt Bắc; Đất Nước (Nguyễn Khoa Điềm)|Đất Nước|Nguyễn Khoa Điềm
R: Ai đã đặt tên cho dòng sông?; Bài thơ về tiểu đội xe không kính; Bến quê; Chuyện người con gái Nam Xương; Những đứa con trong gia đình; Tràng giang; Vội vàng; Ánh trăng; Đoàn thuyền đánh cá; Đây thôn Vĩ Dạ; Đồng chí
D: Thương vợ; Vào phủ chúa Trịnh; Văn tế nghĩa sĩ Cần Giuộc; Đàn ghi ta của Lor-ca
K: Mùa lạc; Đôi mắt (Nam Cao)|Đôi mắt|Nam Cao

// thêm đáp án từ vn_food_001
# + Kể tên một món bún
R: Bún gỏi dà|bun goi gia
D: Bún bề bề|bun be be ha long; Bún chả chìa|bun cha chia buon ma thuot; Bún chả cua; Bún rạm|bun ram binh dinh; Bún tằm bì
K: Bún cá ngừ um|bun ca ngu; Bún song thằn|bun song than an thai

// thêm đáp án từ vn_his_001
# + Kể tên một triều đại hoặc nhà nước phong kiến trong lịch sử Việt Nam
D: Chúa Trịnh|phu chua trinh; Thời Hai Bà Trưng|trung nu vuong
K: Chúa Bầu|vu van mat; Nhà Mạc ở Cao Bằng|mac cao bang
`;
