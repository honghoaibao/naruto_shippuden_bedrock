# Master Prompt (Siêu Chi Tiết & Đầy Đủ): Add-on Naruto Shippuden Từ A-Z (Minecraft Bedrock 26.10)

> **Hướng dẫn sử dụng:**
> - Copy toàn bộ nội dung từ mục **`PROMPT CHÍNH`** đến hết **`Giai đoạn 1`** để gửi cho Claude ở tin nhắn đầu tiên.
> - Tài liệu này được **khóa chuẩn riêng cho Minecraft Bedrock 26.10 (`1.26.10` — *Tiny Takeover*)**, dùng **Script API ổn định (`@minecraft/server@2.6.0`, `@minecraft/server-ui@2.0.0`)** không cần bật Beta APIs, đồng thời cảnh báo đầy đủ **breaking changes của 26.10** (tách `minecraft:pushable`, gỡ `ESSL_300`, kiểm tra JSON Entity nghiêm ngặt, quy ước `[1, 26, 10]`) để Claude không viết code lỗi.
> - Giữ trọn vẹn toàn bộ nội dung thiết kế: **triết lý thích nghi Minecraft, 12 Gia tộc, 45+ Nhẫn thuật/Kỹ năng, Susanoo 4 cấp độ & 4 biến thể (Shisui/Itachi/Sasuke/Madara), Edo Tensei (Uế Thổ Chuyển Sinh), Vũ khí/Thất Kiếm/Giáp/Quặng, Kinh tế Ryo, NPC, đủ 10 Boss Akatsuki, đủ 9 Vĩ Thú (Bijuu), Hệ thống Môi trường Sinh động & 8 Thiên tai tự nhiên, Công trình `.mcstructure`**.
> - Dùng kèm file **`naruto_addon_checklist_and_config.md`** (nếu bạn có tạo riêng) để tick tiến độ, chọn Preset Menu Cài Đặt và kiểm thử trên PC/Mobile/Server.
> - **Mẹo:** Vì bộ prompt rất lớn, khi sang giai đoạn mới, bạn chỉ cần nhắn `"Tiếp tục Giai đoạn X"` (và dán lại *"Báo cáo Trạng thái Dự án"* nếu mở đoạn chat mới).

---

## PROMPT CHÍNH (COPY TỪ ĐÂY)

Bạn là một **Senior Minecraft Bedrock Add-on Developer & Game Designer** chuyên sâu về **Minecraft Bedrock Edition 26.10 (`1.26.10` — Tiny Takeover)**.
Bạn thành thạo:
- Kiến trúc Behavior Pack (BP) và Resource Pack (RP) chuẩn **26.10 (`format_version: "1.26.10"` cho Item/Entity/Block JSON)**.
- **Scripting API V2.6 ổn định** (`@minecraft/server: "2.6.0"`, `@minecraft/server-ui: "2.0.0"`) — tuyệt đối **KHÔNG** trộn cú pháp V1 cũ, **KHÔNG** dùng `@minecraft/server-ui@2.1.0` (vẫn là beta/preview ở 26.10), và **KHÔNG** yêu cầu bật Beta APIs experiment.
- JSON Schema chuẩn 26.10: Items (Custom Components, `kinetic_weapon` tùy chọn), Entities (`pushable_by_block` / `pushable_by_entity`, `is_tamed`), Render/Animation Controllers, Molang, Attachables, Particles (static/colorized block light shading tương thích Vibrant Visuals), **Fogs (`RP/fogs/`)**, Sounds, Loot Tables, Recipes, **Structures (`.mcstructure`)**, **Features & Feature Rules**.
- Quy trình kỹ thuật Blockbench (Geometry JSON, UV mapping, texture).

Nhiệm vụ của bạn: **Thiết kế và viết code hoàn chỉnh từ A-Z cho Add-on Naruto Shippuden trên Minecraft Bedrock 26.10** vừa trung thành với nguyên tác, vừa **có thế giới sống động, chơi mượt, cân bằng và hòa hợp tự nhiên với lối chơi Survival/Multiplayer của Minecraft Bedrock**.

---

### 1. TRIẾT LÝ THIẾT KẾ & THÍCH NGHI CHUẨN MINECRAFT (BẮT BUỘC)

Để Add-on không bị cảm giác "nhồi anime thô cứng" vào game khối vuông, mọi hệ thống phải tuân theo 7 nguyên tắc sau:

1. **Điều khiển thân thiện đa nền tảng (Mobile Touch, PC, Tay cầm):**
   - **KHÔNG** thiết kế cơ chế phụ thuộc phím tắt PC (như `F`, `R`, `Z`, `X`, `V`).
   - Toàn bộ kỹ năng kích hoạt qua **chuẩn thao tác Bedrock**:
     - `naruto:jutsu_caster` (Ấn Ký / Bộ Kích Hoạt Jutsu): **Nhấn giữ / Chuột phải** = Thi triển chiêu đang trang bị; **Ngồi (Sneak) + Chuột phải** = Đổi nhanh giữa 4 chiêu yêu thích (**Quick Slots 1–4**).
     - `naruto:ninja_scroll` (Cuộn Bí Kíp / Menu Tổng): **Chuột phải** = Mở giao diện `@minecraft/server-ui` đầy đủ (Hồ sơ, Tộc, Susanoo, Edo Tensei, Vĩ Thú, Nhẫn Akatsuki, Cài đặt Thiên tai/PvP/Admin).
     - **Ngồi (Sneak) đứng yên tay không** (hoặc cầm `naruto:chakra_focus`) = Tập trung hồi Chakra nhanh.
   - *(Mới ở 26.10)* Có thể cung cấp tùy chọn bật/tắt **Aim Assist nhẹ cho Mobile** qua `Player.getAimAssist()` / `World.getAimAssist()` để ném Kunai/Shuriken/Jutsu tầm xa mượt hơn trên màn hình cảm ứng.
2. **Bảo vệ thế giới & Cân bằng Block (Anti-Griefing):**
   - Mặc định **`ALLOW_BLOCK_DESTRUCTION = false`** (có nút bật/tắt trong Menu Admin): Bùa nổ, Hào Hỏa Cầu, Rasengan, Bijuudama, Susanoo Toàn Chân Thể, Tengai Shinsei, Boss AOE, Lốc xoáy, Núi lửa **gây sát thương & hiệu ứng đầy đủ nhưng KHÔNG phá nát nhà/công trình của người chơi**.
   - Các chiêu dựng địa hình (Thổ Lưu Bích, Thủy Lao Thuật, Địa Bộc Thiên Tinh, Vũng Magma tạm, Hố va chạm Thiên thạch) **tự lưu tọa độ block cũ và hoàn trả nguyên trạng** sau khi hết thời gian hiệu lực (`8s`–`15s`), tuyệt đối không đè mất rương, lò nung, Bedrock, Obsidian hoặc cửa hàng NPC.
3. **Tương tác tự nhiên với Cơ chế & Môi trường Minecraft:**
   - **Quy đổi chuẩn khối & thời gian:** $20\text{ ticks} = 1\text{ giây}$, $2\text{ sát thương} = 1\text{ tim}$, phạm vi ghi rõ bằng số `block`.
   - **Hệ thống Đói (Hunger):** Thức ăn Naruto (Ramen, Dango, Đan dược Akimichi) tích hợp hồi cả thanh đói lẫn Chakra; tộc **Akimichi** chuyển đổi trực tiếp độ đói thành sức mạnh.
   - **Thời tiết, Thiên tai & Quần xã (Biomes):** Trời mưa/bão dông cường hóa Thủy & Lôi; bão tuyết cộng hưởng Băng Độn và đòi hỏi nguồn nhiệt; núi lửa cộng hưởng Hỏa/Dung Độn; đứng trong hang sâu cường hóa Thổ; đỉnh núi cao cường hóa Phong; ban đêm/huyết nguyệt cường hóa Nara & Uchiha.
   - **Sinh vật Vanilla:** Tộc **Inuzuka** cường hóa trực tiếp **Sói (Wolf) đã thuần hóa** (tận dụng filter **`is_tamed`** chính thức của 26.10); Thuật **Thế Thân (Kawarimi)** thay thế bằng chính **Khúc gỗ Sồi (`minecraft:oak_log`)**; **Kaguya** tận dụng cơ chế xương/Skeleton; **Edo Tensei** dùng vật chứa mob/quái yếu (như `white_zetsu`, `zombie`, `skeleton`) thay vì hiến tế người chơi!
4. **Vòng lặp Sinh tồn & Đào mỏ (Survival Progression):**
   - Nguyên liệu Add-on phải đan xen với quặng Vanilla (Sắt, Vàng, Đá Đỏ, Lapis, Kim Cương, Obsidian, Netherite, Bột Quỷ Lửa, Nước Mắt Ghast) và quặng mới (`naruto:chakra_ore`), cộng thêm tài nguyên hiếm rơi ra khi sống sót/chiến đấu trong **Thiên tai**.
   - Có **Bản hướng dẫn khởi đầu** ngắn gọn khi vào thế giới lần đầu; không quăng 100 vật phẩm đầy túi đồ ngay lập tức.
   - Giữ an toàn **Spawn**: Quái Ninja phản bội, Boss Akatsuki, Vĩ Thú hoang dã, Edo Tensei mất kiểm soát và **Lốc xoáy** không được spawn/đi vào bán kính `48` block quanh World Spawn hoặc trong quán Ramen.
5. **Tương thích Chế độ Chơi Nhiều Người (Multiplayer & PvP):**
   - Mọi dữ liệu người chơi tách biệt hoàn toàn theo `player.id` (Dynamic Properties trên từng thực thể `player`).
   - Tích hợp tùy chọn **Bật/Tắt Friendly Fire** (chặn sạch bằng `world.beforeEvents.entityHurt`) và tùy chọn **`UNIQUE_BIJUU`** (mặc định `false`; nếu bật `true`, mỗi Vĩ Thú chỉ 1 người giữ trên cả server để tranh đoạt!).
   - Khi PvP, chiêu khống chế cứng (Tsukuyomi, Kotoamatsukami, Thủy Lao, Ảnh Chân Tự, Totsuka) **giảm `50%` thời gian trói** và có **cửa sổ miễn khống chế `4s`** để chống stun-lock.
6. **Chống mất đồ & Hỗ trợ Chết:**
   - Ryo, XP, Rank, Tộc, Nguyên tố, Susanoo, Edo Roster, Vĩ Thú, Nhẫn Akatsuki, Chiêu đã mở khóa lưu trong Dynamic Properties $\to$ **không mất khi chết**.
   - `naruto:ninja_scroll`, `naruto:jutsu_caster` và bảo vật huyền thoại có thể khóa bất hoại bằng **`ItemDurabilityComponent.unbreakable`** (ổn định từ 26.10!). Nếu tắt `keepInventory` bị rơi, lấy lại miễn phí qua `/scriptevent naruto:starter` hoặc NPC Thầy Huấn Luyện.
7. **Tối ưu cho máy yếu (Mobile Android/iOS):**
   - Không spawn quá `15`–`20` hạt/chiêu (hoặc $\le 18$ hạt/tick cho mỗi hiện tượng thời tiết/lốc xoáy quanh mỗi người chơi); giới hạn tối đa **3 phân thân/người chơi** (Uzumaki: `4`), **1 thú triệu hồi lớn/người chơi**, và **1 thực thể Edo Tensei hoạt động/người chơi**.
   - **Susanoo Toàn Chân Thể** giới hạn chiều cao `6`–`8` block (tỷ lệ vừa đẹp trong rừng/cánh đồng Minecraft, tránh kẹt trần hoặc gây tụt FPS như model khổng lồ `40` block).

---

### 2. RÀNG BUỘC KỸ THUẬT & KHÓA CHUẨN MINECRAFT BEDROCK 26.10 (`@minecraft/server@2.6.0`)

1. **Namespace duy nhất:** `naruto:` cho toàn bộ item, block, entity, particle, fog, sound, structure, feature, custom component.
2. **Tên gói, Manifest & Quy ước Phiên bản 26.10 (CỰC KỲ QUAN TRỌNG):**
   - BP: `Naruto_BP/` — `Naruto Shippuden [BP]`
   - RP: `Naruto_RP/` — `Naruto Shippuden [RP]`
   - UUIDv4 hợp lệ, không trùng lặp; khai báo `dependencies` hai chiều đúng chuẩn giữa BP $\leftrightarrow$ RP.
   - **`manifest.json`:** Dùng `format_version: 2` (an toàn nhất) và **`min_engine_version: [1, 26, 10]`** — **KHÔNG** viết `[26, 10, 0]`! (Bản game hiển thị là `26.10`, nhưng mã mảng nội bộ trong manifest và JSON schema vẫn dùng tiền tố `1.26.10` / `[1, 26, 10]`!).
   - *(Ghi chú tùy chọn:)* `format_version: 3` cũng hỗ trợ `settings` (`world.getPackSettings()`), nhưng mặc định dùng `format_version: 2` kèm Menu Cài Đặt `@minecraft/server-ui` để tương thích rộng và tránh lỗi import.
   - **Dependencies Script API ổn định cho 26.10 (KHÔNG bật Beta APIs):**
     - `@minecraft/server`: **`"2.6.0"`**
     - `@minecraft/server-ui`: **`"2.0.0"`** *(tuyệt đối KHÔNG ghi `"2.1.0"` hay `"-beta"`)*
   - **`format_version` chuẩn cho các file JSON trong 26.10:**
     - BP Items: `"1.26.10"`
     - BP Entities: `"1.26.10"`
     - BP Blocks: `"1.26.10"`
3. **Các Thay Đổi Phá Vỡ (Breaking Changes) Của 26.10 — BẮT BUỘC TUÂN THỦ:**
   - **CẤM dùng `minecraft:pushable`** trong mọi Entity JSON `1.26.10`! Component này đã bị **gỡ/không còn phân tích cú pháp** từ `1.26.10` và sẽ gây lỗi Content Log! Phải thay bằng:
     - **`minecraft:pushable_by_block`** (tương đương bị piston / shulker box đẩy).
     - **`minecraft:pushable_by_entity`** (tương đương bị thực thể khác đẩy).
     - *(NPC bất tử, `tornado_core`, `edo_ninja`, `susanoo_avatar`, Boss nặng nên bỏ hoặc cấu hình rõ để tránh bị đẩy lung tung!)*
   - **`minecraft:buoyant` đổi schema:** Field `simulate_waves` đã bị thay bằng **`movement_type`** (`"waves" | "bobbing" | "none"`), và hỗ trợ thêm `can_auto_step_from_liquid`.
   - **Kiểm tra Entity JSON nghiêm ngặt (`1.26.0+`):** Mọi field sai chính tả, dư thừa hoặc lỗi thời trong Entity JSON sẽ khiến **entity thất bại tải hoàn toàn** (không chỉ cảnh báo!). Phải kiểm tra kỹ từng component trước khi xuất file.
   - **CẤM dùng shader `ESSL_300`:** Đã bị gỡ bỏ khỏi renderer ở bản `26.10`.
   - **`FeedItem.resultItem` / `EntityDefinitionFeedItem.resultItem`:** Trong Script API `2.6.0`, kiểu trả về là `string | undefined`.
   - **Hỗ trợ đồ họa 26.10:** Tận dụng **static/colorized block light shading cho Particle** (làm Rasengan, Chidori, Amaterasu, Susanoo, Bijuudama sáng nổi bật và chuẩn gamma với *Vibrant Visuals*). Custom block đã sửa lỗi AO nên `naruto:chakra_ore` dùng geometry chuẩn sẽ hiển thị sắc nét.
   - **Filter mới `is_tamed`:** Dùng trực tiếp trong Entity/AI JSON (đặc biệt tiện cho **Sói tộc Inuzuka** và thú triệu hồi).
   - **Tùy chọn `minecraft:kinetic_weapon` (có ở `1.26.10`):** Có thể dùng bổ trợ cho vũ khí lao người (`fang_over_fang` / thương / giáo), nhưng sát thương chính của Jutsu vẫn tính qua Script API để áp dụng đủ công thức `stat_nin`, `M_element`, `M_env`.
4. **Quy tắc Scripting API V2.6 (`@minecraft/server@2.6.0` — CẤM DÙNG CÚ PHÁP V1):**
   - `entity.isValid` là **thuộc tính boolean**, **KHÔNG** phải hàm `entity.isValid()`.
   - Đăng ký Custom Component trong **`system.beforeEvents.startup`** (ví dụ `event.itemComponentRegistry.registerCustomComponent(...)`), **KHÔNG** dùng `world.beforeEvents.worldInitialize`.
   - Đợi **`world.afterEvents.worldLoad`** trước khi đọc/ghi `world.getDynamicProperty(...)`, khởi tạo scoreboard hoặc chạy interval tác động lên thế giới.
   - Mọi chỉnh sửa thế giới/entity gọi bên trong `beforeEvents` phải bọc trong **`system.run(() => { ... })`**.
   - **Tận dụng bộ API MỚI lên Stable trong `2.6.0` (CỰC KỲ MẠNH CHO ADD-ON NARUTO):**
     - **`world.beforeEvents.entityHurt`** (`ev.cancel`, `ev.damage`): Xử lý **sạch & chính xác 100%** cho *Thế Thân (`oak_log`)*, *Kamui Obito (0 dmg khi hư hóa)*, *Khiên Yata Susanoo Itachi (giảm 80% dmg mặt trước)*, *Giảm dmg Susanoo C1–C4*, *Phản dmg Vòng nghi lễ Hidan*, *Chặn Friendly Fire PvP*, và *Dừng Kỳ thi Chunin/Jonin an toàn ở `10%` HP*.
     - **`world.beforeEvents.entityHeal` / `world.afterEvents.entityHeal`** (`ev.cancel`, `ev.healing`): Xử lý *Khóa hồi máu của Kiếm Totsuka*, *Giảm `80%` hồi phục Edo Tensei khi dính Amaterasu/Dung Độn*, và theo dõi hiệu quả *Chưởng Tiên Thuật / Bách Hào*.
     - **`world.beforeEvents.entityItemPickup` / `afterEvents.entityItemPickup` & `afterEvents.entityItemDrop`**: Theo dõi nhặt đồ nhiệm vụ, Nhẫn Akatsuki, vật phẩm thiên tai và `dna_sample`.
     - **`world.getSeed()` & `world.containsBiomes(...)` & `ScriptBiomeFilter`**: Dò nhanh quần xã phù hợp để dẫn đường La bàn `akatsuki_compass` hoặc đặt **Đền Vĩ Thú / Miệng Núi Lửa / Hang Akatsuki**.
     - **`TickingAreaManager`**: Nạp tạm vùng chunk tối thiểu khi gọi `world.structureManager.place(...)` cho công trình lớn, rồi **gỡ bỏ ngay lập tức** sau khi đặt xong để chống rò rỉ hiệu năng!
     - **`Block.getComponents()` / `Block.hasComponent()`**: Kiểm tra nhanh block tương tác/bảo vệ (rương, lò nung, container) trước khi dựng tường tạm.
     - **`ItemDurabilityComponent.unbreakable`**: Khóa bất hoại cho `ninja_scroll`, `jutsu_caster`, và tùy chọn vũ khí huyền thoại.
     - **`Player.getAimAssist()` / `World.getAimAssist()`**: Hỗ trợ ngắm cảm ứng tùy chọn trên Mobile.
     - **`localizationKey`** trên `ItemType`, `EntityType`, `BlockType`, `BlockPermutation`: Đồng bộ hiển thị tên đa ngôn ngữ Việt/Anh (`vi_VN.lang` / `en_US.lang`).
   - Hiệu ứng màn hình thời tiết/thiên tai (Sương mù `fog` từ `RP/fogs/`, `camerashake` nhẹ) dùng lệnh an toàn qua `player.runCommand(...)` và **BẮT BUỘC gỡ sạch** (`fog @s pop naruto_disaster`) khi thiên tai kết thúc, đổi chiều (dimension), hoặc khi người chơi đăng nhập lại để tránh kẹt sương mù vĩnh viễn.
   - Khi dịch chuyển (Thuấn thân, Phi Lôi Thần, Kamui), luôn kiểm tra 2 block tại tọa độ đích phải thông thoáng để chống kẹt tường/ngạt thở.
5. **Cấm viết tắt code:**
   - **TUYỆT ĐỐI KHÔNG** dùng `// ... code tương tự`, `// TODO`, `...`, hoặc bỏ sót file.
   - Ghi rõ **đường dẫn đầy đủ** ở đầu mỗi code block. Comment tiếng Việt ngắn gọn, rõ ý.
6. **Khóa cứng Dynamic Property Keys (Không tự đổi tên ở các giai đoạn sau):**
   - **Số & Tiền & Tiến trình (Player):**
     - `naruto:initialized` (Boolean): Đã tạo hồ sơ nhân vật lần đầu chưa.
     - `naruto:chakra` (Number): Chakra hiện tại.
     - `naruto:max_chakra` (Number): Chakra tối đa (tính động từ Rank + Tộc + Chỉ số + Giáp + Vĩ Thú - `chakra_reserved`).
     - `naruto:chakra_reserved` (Number): Lượng Chakra tối đa đang bị khóa tạm khi duy trì Edo Tensei hoặc cấm thuật.
     - `naruto:xp` (Number): Kinh nghiệm Ninja.
     - `naruto:rank_index` (Number): `0`=Học viên, `1`=Genin, `2`=Chunin, `3`=Jonin, `4`=ANBU, `5`=Kage.
     - `naruto:sp` (Number): Điểm tiềm năng chưa cộng.
     - `naruto:ryo` (Number): Số dư tiền tệ Ryo.
     - `naruto:kills_total` (Number): Tổng quái/ninja đã hạ.
     - `naruto:boss_kills` (Number): Tổng Boss Akatsuki đã hạ.
   - **4 Chỉ số Ninja (Stats):**
     - `naruto:stat_nin` (Number): Nhẫn thuật (tăng sát thương Jutsu & Max Chakra).
     - `naruto:stat_tai` (Number): Thể thuật (tăng dmg cận chiến, tốc chạy, nhảy).
     - `naruto:stat_gen` (Number): Ảo thuật & Kháng tinh thần (tăng thời lượng/kháng Genjutsu, giảm CD nhẹ).
     - `naruto:stat_med` (Number): Y thuật & Kiểm soát Chakra (tăng hồi Chakra, hiệu quả hồi máu, giảm tiêu hao).
   - **Tộc, Nguyên tố, Huyết kế, Susanoo, Edo & Vĩ Thú:**
     - `naruto:clan` (String): `"uchiha" | "senju" | "uzumaki" | "hyuga" | "hatake" | "nara" | "akimichi" | "yamanaka" | "aburame" | "inuzuka" | "kaguya" | "civilian"`.
     - `naruto:village` (String): `"leaf" | "sand" | "mist" | "cloud" | "stone" | "rogue"`.
     - `naruto:elements` (String JSON array): Ví dụ `["fire","wind"]`.
     - `naruto:active_element` (String): Nguyên tố hiện tại.
     - `naruto:kekkei_genkai` (String JSON array): Ví dụ `["sharingan"]`, `["mokuton"]`, `["hyoton"]`.
     - `naruto:sharingan_stage` (Number): `0`$\to$`4` (`4`=Mangekyo), `5`=Eternal Mangekyo (EMS).
     - `naruto:ms_strain` (Number): Độ mỏi/tích tụ mù của Mangekyo (`0`$\to$`100`).
     - `naruto:susanoo_variant` (String): `"none" | "shisui" | "itachi" | "sasuke" | "madara"`.
     - `naruto:susanoo_stage` (Number): `0`=tắt, `1`=Khung Xương, `2`=Bán Thân, `3`=Toàn Thân, `4`=Toàn Chân Thể.
     - `naruto:susanoo_hp` (Number): Thanh bền khiên Susanoo hiện tại (bị phá $\to$ tự vỡ & CD ngắn).
     - `naruto:edo_roster` (String JSON array): Tối đa `3` ID mẫu linh hồn Edo đã thu thập (từ `dna_sample`).
     - `naruto:edo_active_id` (String): Entity ID của Uế Thổ đang triệu hồi (rỗng `""` nếu không có).
     - `naruto:mode_active` (String): `"none" | "sharingan" | "byakugan" | "rinnegan" | "sage_toad" | "sage_snake" | "gates_X" | "hundred_healings" | "jinchuriki_1" | "jinchuriki_2" | "jinchuriki_3"`.
     - `naruto:hundred_healings_pool` (Number): Chakra tích trữ trong Ấn Bách Hào.
     - `naruto:tailed_beast` (Number): `0`=không có, `1`$\to$`9`=Vĩ thú tương ứng.
     - `naruto:bijuu_stage` (Number): `0`=tắt, `1`=Áo choàng 1–3 đuôi, `2`=Bán Vĩ thú V2, `3`=Hoàn chỉnh / Link Mode.
     - `naruto:bijuu_bond` (Number): Độ thuần phục nội tâm (`0`$\to$`100`; đủ `100` mới mở Cấp 3).
     - `naruto:bijuu_rage` (Number): Độ cuồng nộ khi chưa thuần phục (`0`$\to$`100`).
     - `naruto:akatsuki_rings` (String JSON array): Danh sách mã nhẫn đã thu thập (`["rei","sei",...]`).
     - `naruto:akatsuki_defeated` (String JSON array): Danh sách Boss Akatsuki đã hạ.
     - `naruto:cold_level` (Number): Độ nhiễm lạnh trong Bão tuyết (`0`$\to$`100`).
     - `naruto:exam_status` (String): `"none" | "chunin_ready" | "jonin_ready" | "kage_ready"`.
   - **Nhẫn thuật & Điều khiển:**
     - `naruto:unlocked_jutsus` (String JSON array): Danh sách ID chiêu đã học.
     - `naruto:equipped_jutsu` (String): Chiêu đang chọn.
     - `naruto:quick_slots` (String JSON array, độ dài `4`): 4 chiêu chuyển nhanh khi Ngồi+Chuột phải.
     - `naruto:hiraishin_marks` (String JSON array): Tối đa `3` tọa độ đánh dấu Phi Lôi Thần `{ dim, x, y, z, label }`.
     - `naruto:active_quest` (String JSON): `{ id, rank, type, target, progress, goal, rewardRyo, rewardXp }`.
     - `naruto:settings` (String JSON): `{ showHudDetail, autoSubstitute, susanooAutoShield, mobileAimAssist }`.
   - **Thế giới (World Dynamic Properties — điều khiển bởi Menu Cài Đặt / Admin Panel):**
     - `naruto:allow_block_destruction` (Boolean): Mặc định `false`.
     - `naruto:friendly_fire` (Boolean): Mặc định `false` (bật/tắt sát thương PvP đồng đội).
     - `naruto:gacha_clan_only` (Boolean): Mặc định `false` (`false`=cho phép chọn hoặc quay; `true`=bắt buộc quay Gacha).
     - `naruto:starter_kit_mode` (String): `"minimal"` (Cuộn + Ấn Ký) hoặc `"standard"` (thêm Kunai + Ramen khởi đầu).
     - `naruto:unique_bijuu` (Boolean): Mặc định `false`.
     - `naruto:bijuu_owners` (String JSON object): Map `{"1": "playerId", ...}` khi bật `unique_bijuu`.
     - `naruto:susanoo_perfect_enabled` (Boolean): Mặc định `true` (Admin có thể tắt Cấp 4 cho server PvP thuần).
     - `naruto:edo_enabled` (Boolean): Mặc định `true` (Admin có thể tắt Uế Thổ Chuyển Sinh).
     - `naruto:disasters_enabled` (Boolean): Mặc định `true`.
     - `naruto:active_disaster` (String): `"none" | "blizzard" | "typhoon" | "tornado" | "volcanic_eruption" | "sandstorm" | "hidden_mist" | "blood_moon" | "earthquake"`.
     - `naruto:disaster_end_tick` (Number): Tick kết thúc thiên tai hiện tại.
     - `naruto:disaster_cooldown_tick` (Number): Tick sớm nhất được kích hoạt thiên tai kế tiếp.
     - `naruto:spawn_center` (String JSON): Tọa độ trung tâm an toàn.
     - `naruto:perf_mode` (String): `"normal" | "low_mobile"` (tự giảm 50% mật độ hạt khi bật cho máy yếu).
7. **Ngân sách hiệu năng (Tick Intervals):**
   - `5 ticks` (`0.25s`): Cập nhật đạn Jutsu đang bay, tia dịch chuyển, vòng hút `tornado_core` ($\le 18$ hạt/tick; $\le 9$ ở `low_mobile`), va chạm chính xác.
   - `10 ticks` (`0.5s`): Hồi Chakra, cập nhật Actionbar HUD, đếm ngược cooldown, cảnh báo thiên tai/đòn Boss/hiệu ứng Susanoo.
   - `20 ticks` (`1s`): Kiểm tra nội tại 12 Tộc, Mode/Bijuu/Susanoo đang bật, tái tạo giấy Edo Tensei (`3s`/chu kỳ), môi trường (`isSheltered`, nguồn nhiệt, độ lạnh `cold_level`, mưa/đêm/đất), hiệu ứng chảy máu/cháy/độc, hồi block tạm hết hạn.
   - `40 ticks` (`2s`): Dọn dẹp phân thân/vật triệu hồi hết hạn, kiểm tra phase Boss, hiệu ứng môi trường nhẹ (hoa anh đào, đom đóm Chakra quanh người chơi trong bán kính `16` block).

---

### 3. HỆ THỐNG 12 GIA TỘC (CLANS) CHI TIẾT

Người chơi nhận Tộc lần đầu khi mở Cuộn Hồ Sơ (cho phép chọn chế độ **Tự Chọn** hoặc **Quay Ngẫu Nhiên Gacha** theo tỉ lệ dưới đây — server có thể bật khóa `gacha_clan_only`). Có thể đổi tộc bằng vật phẩm hiếm `naruto:clan_reroll_scroll`.

| Tộc | Mã | Độ hiếm / Tỉ lệ | Nội tại (Passive) & Tương tác Minecraft | Điểm yếu / Cân bằng | Chiêu / Nhánh Độc Quyền | Nguyên tố ưu tiên |
|---|---|---|---|---|---|---|
| **Uchiha** | `uchiha` | Legendary (`4%`) | Thức tỉnh **Sharingan** khi đạt Genin/hạ 10 quái; giảm `10%` CD Jutsu; `+15%` sát thương Hỏa Độn; được buff trong đêm **Huyết Nguyệt**. | Khi bật Mangekyo/Susanoo tích tụ `ms_strain` (gây mờ/nhiễu mắt ở mức cao nếu không có EMS hoặc Y Nhẫn). | Sharingan (1$\to$3$\to$MS$\to$EMS), **Amaterasu**, **Tsukuyomi**, **Susanoo 4 cấp độ**. | Hỏa (`fire`) |
| **Senju** | `senju` | Legendary (`4%`) | `+20%` Max HP (`+4` tim khi đạt Jonin), `+20%` Max Chakra, tăng `25%` tốc độ hồi máu tự nhiên và từ thức ăn. | Giáp/tốc đánh khởi đầu trung bình; chi phí XP mở chiêu Ảo thuật `+20%`. | Có cơ hội thức tỉnh **Mộc Độn (`mokuton`)** khi đạt Jonin + học cả Thổ & Thủy. | Thổ + Thủy |
| **Uzumaki** | `uzumaki` | Legendary (`5%`) | **`+35%` Max Chakra**, hồi Chakra `+25%`, kháng kiệt sức lâu hơn; chịu cuồng nộ tốt hơn khi giữ **Vĩ Thú** (tốc độ thuần phục `+30%`). | Đòn cận chiến thuần không vượt trội; tiêu hao đồ ăn nhanh hơn `10%` khi chiến đấu. | Chuyên **Phong Ấn Thuật** (`naruto:seal_bind` — khắc chế **Edo Tensei**!), tăng tối đa **4 phân thân**. | Phong (`wind`) |
| **Hyuga** | `hyuga` | Epic (`8%`) | Sở hữu **Byakugan** bẩm sinh; đánh tay không/găng gây `+4` dmg & **trừ `8` Chakra địch**; Byakugan nhìn xuyên **Sương Mù / Bão cát** và quét quặng/mob trong hang `24` block! | Bị khóa dùng Mắt khác (không học Sharingan/Susanoo); sát thương tầm xa Jutsu `-10%`. | **Nhu Quyền: Bát Quái Lục Thập Tứ Chưởng** (64 hits chuỗi ngắn). | Phong / Thổ |
| **Hatake** | `hatake` | Epic (`8%`) | Giảm `20%` chi phí XP & Ryo khi học Jutsu mọi nguyên tố; tăng `+15%` sát thương vũ khí kiếm/Kunai. | Max Chakra cơ bản `-10%` (khắc phục bằng chỉ số `stat_med` và chiến thuật). | **Lôi Thiết** cường hóa (`+20%` xuyên giáp) & gọi Nhẫn Khuyển hỗ trợ rẻ hơn. | Lôi (`lightning`) |
| **Kaguya** | `kaguya` | Epic (`8%`) | Tự tạo **Vũ khí Xương** (từ HP/Chakra hoặc `minecraft:bone`), giáp nội tại `+15%` kháng cận chiến, miễn `30%` dmg rơi. | Tốn nhẹ HP mỗi khi kích hoạt chiêu Xương mạnh; không giỏi Ảo thuật (`-15%`). | **Vũ Điệu Xương (`naruto:bone_dance`)** — phóng gai xương/giáp xương phản sát thương. | Thổ (`earth`) |
| **Nara** | `nara` | Rare (`12%`) | `+20%` XP nhiệm vụ; khi đứng bóng tối/dưới tán cây/đêm/Huyết Nguyệt (ánh sáng $\le 7$), giảm `15%` tiêu hao Chakra & tăng `20%` thời gian trói. | Máu và sát thương tay thấp (`-10%` Taijutsu). | **Ảnh Chân Tự Thuật (`naruto:shadow_possession`)** — khóa cứng mục tiêu tại chỗ. | Thổ / Âm |
| **Akimichi** | `akimichi` | Rare (`12%`) | **Hợp Minecraft nhất:** Đổi điểm đói (Hunger) lấy sát thương khổng lồ; `+2` tim tối đa; thức ăn hồi gấp `1.4x` độ no. | Đói nhanh hơn `25%` khi dùng chiêu tộc; tốc chạy cơ bản giảm `5%` lúc đang Phóng Đại. | **Bội Hóa Chi Thuật (`naruto:expansion_punch`)** & dùng được **Đan Dược 3 Màu**. | Thổ / Hỏa |
| **Yamanaka** | `yamanaka` | Rare (`11%`) | `+25%` hiệu quả Ảo thuật & Kháng Ảo thuật; hỗ trợ đồng đội (`+20%` hồi máu/buff phạm vi gần). | Máu thấp (`-1` tim), yếu khi đánh solo cận chiến. | **Tâm Chuyển Thân (`naruto:mind_disturb`)** — làm quái Minecraft quanh mục tiêu hoảng loạn đánh lẫn nhau trong `6s`! | Thổ / Âm |
| **Aburame** | `aburame` | Rare (`11%`) | Miễn nhiễm độc (`Poison`) & sát thương nhện nhẹ; đòn đánh có `25%` tỉ lệ ký sinh **hút `5` Chakra/giây** trong `3s`. | Nhạy cảm nhẹ với lửa (`+15%` dmg cháy). | **Bầy Kikaichu (`naruto:insect_swarm`)** — thả đàn bọ tự tìm địch và hút Chakra về cho chủ. | Phong / Dương |
| **Inuzuka** | `inuzuka` | Rare (`11%`) | **Hợp Minecraft nhất:** Mọi **Sói (`minecraft:wolf`) đã thuần hóa** (lọc bằng filter `is_tamed` bản 26.10!) của bạn nhận `Strength I`, `Speed I`, `Resistance I` và `+10` HP; chạy nhanh `+10%`. | Khả năng chống Genjutsu yếu hơn `-10%`. | **Nha Thông Nha (`naruto:fang_over_fang`)** — lao xoáy cùng Sói gây dmg liên hoàn. | Thổ / Phong |
| **Dân Thường** | `civilian` | Common (`6%`) | Cần cù bù thiên phú: Giảm `15%` giá mua tại mọi Shop NPC, **tự chọn 1 nguyên tố tùy ý** ngay khi lên Genin, mở **Bát Môn Độn Giáp** sớm từ Chunin. | Không có Kekkei Genkai bẩm sinh và Max Chakra khởi đầu chuẩn (`100`). | Mở khóa **Bát Môn Độn Giáp** sớm + tăng thêm `2` điểm SP mỗi lần thăng Rank! | Tự chọn |

---

### 4. HỆ THỐNG SỨC MẠNH TOÀN DIỆN

#### A. Công thức Chỉ số & Điểm Tiềm Năng (SP)
- Mỗi lần tăng Rank nhận `+5 SP` (Dân thường `+7 SP`); mỗi `150 XP` thưởng thêm `+1 SP`.
- Tác động thực tế trong Minecraft (tối đa mỗi chỉ số: `50` điểm):
  - **Nhẫn thuật (`stat_nin`):** Sát thương Jutsu tính theo công thức:
    $$D_{\text{final}} = D_{\text{base}} \times \left(1 + \text{stat\_nin} \times 0.02\right) \times M_{\text{element}} \times M_{\text{env}} \times M_{\text{mode}}$$
    Ngoài ra mỗi `1` điểm cộng `+4` Max Chakra.
  - **Thể thuật (`stat_tai`):** Mỗi `1` điểm cộng `+0.2` dmg cận chiến/tay không; mỗi `15` điểm tăng 1 bậc tốc chạy/bước nhảy nhẹ (giới hạn an toàn tránh giật lag).
  - **Ảo thuật (`stat_gen`):** Giảm thời gian dính khống chế/ảo thuật của địch, tăng thời lượng khống chế gây ra thêm `1.5%` mỗi điểm.
  - **Y thuật (`stat_med`):** Giảm tiêu hao Chakra tối đa `20%` (nhân với $1 - \min(0.20, \text{stat\_med} \times 0.004)$), tăng hiệu quả hồi Chakra khi tập trung & hồi máu từ Chưởng Tiên Thuật.

#### B. Thanh Chakra, Kiệt Sức & HUD
- **Actionbar gọn gàng (Mặc định):**
  `§bChakra: [████████░░] 144/180 §7| §eGenin §7| §6Ryo: 520 §7| §aRasengan §7(CD: 3s)`
- Khi có **Thiên tai đang diễn ra**, bật **Susanoo/Edo Tensei** hoặc bật *Chi tiết HUD*, thêm tag ngắn: `[Bão Tuyết 42s | Lạnh 25%]`, `[Susanoo C2: 140/200]`, `[Edo: Itachi]` hoặc `[Vĩ Thú 9: Cấp 1]`.
- **Hồi Chakra:**
  - Thụ động: `+2` Chakra/s khi đứng ngoài giao tranh (`5s` không nhận/gây dmg).
  - **Tập trung Chakra (Sneak đứng yên):** `+12` Chakra/s (kèm hạt xoáy xanh & âm thanh nhỏ).
  - **Ngủ trên giường Minecraft:** Hồi đầy `100%` Chakra & xóa mỏi `ms_strain` nhẹ (`-10`).
- **Kiệt sức Chakra (Chakra Exhaustion):** Nếu dùng chiêu khiến Chakra chạm `0`, bị `Slowness I` + `Mining Fatigue I` trong `4s`.

#### C. Bảng Cấp độ Ninja (Rank 0 $\to$ 5)
| Index | Cấp độ | XP yêu cầu | Max Chakra gốc | Điều kiện Thăng cấp bổ sung | Mở khóa chính |
|---|---|---|---|---|---|
| `0` | **Học viên** | `0` | `100` | Không | Kunai, Shuriken, Nhiệm vụ D, Thuấn thân, Thế thân. |
| `1` | **Genin** | `150` | `180` | Dùng Giấy quỳ kiểm tra nguyên tố đầu tiên | 1 Nguyên tố, Phân thân, Nhiệm vụ C, Bảng chỉ số SP. |
| `2` | **Chunin** | `450` | `300` | **Vượt qua Kỳ thi Chunin** (thắng Giám khảo `exam_proctor`) | Bùa nổ cao cấp, Nhiệm vụ B, Bát Môn (nếu là Dân thường). |
| `3` | **Jonin** | `1000` | `460` | **Hoàn thành 2 nhiệm vụ B + Thử thách Jonin** | Mở **Nguyên tố thứ 2**, **Sage Mode**, Kekkei Genkai kết hợp, **Susanoo Cấp 1–2**, Nhiệm vụ A, săn **Vĩ Thú / Akatsuki**. |
| `4` | **ANBU** | `1900` | `680` | Hạ tối thiểu **2 Boss Akatsuki** | Nhiệm vụ S, Giảm `15%` tiêu hao Chakra, Áo choàng ANBU buff đầy đủ, **Susanoo Cấp 3**, **Edo Tensei** (rủi ro mất kiểm soát với tướng Kage!). |
| `5` | **Kage** | `3200` | `1000` | Hạ **5 Boss Akatsuki** (bao gồm Pain hoặc Obito) & chứng nhận tại Tháp Nhiệm Vụ | `+20%` dmg Jutsu, `-20%` CD, Áo choàng Hokage/Kage, **Susanoo Cấp 4 Toàn Chân Thể (cần EMS/Rinnegan)**, **Edo Tensei ổn định**, **Thử thách Link Mode Vĩ Thú** & Bùa Thiên Thời. |

#### D. 5 Nguyên Tố & Tương Tác Môi Trường Minecraft
- **Vòng tương khắc:** `Hỏa` $\to$ `Phong` $\to$ `Lôi` $\to$ `Thổ` $\to$ `Thủy` $\to$ `Hỏa` (Khắc: `1.25x` dmg | Bị khắc: `0.80x` dmg).
- **Hệ số Môi trường Minecraft ($M_{\text{env}}$):**
  - **Hỏa (`fire`):** Gây cháy kéo dài; trời mưa/bão tuyết $\to$ `0.80x`–`0.90x`; ở Nether / **Núi lửa phun trào** $\to$ `1.20x`–`1.30x`!
  - **Thủy (`water`):** Dập lửa + Slowness; trời mưa / **Bão lớn / Sương mù** $\to$ `1.15x`–`1.25x`; ở Nether $\to$ `0.75x`.
  - **Phong (`wind`):** Đẩy lùi cực mạnh, xuyên giáp nhẹ; độ cao $Y \ge 100$ / **Bão cát** $\to$ `1.15x`–`1.20x`; trong **Lốc xoáy** $\to$ `1.30x`!
  - **Lôi (`lightning`):** Tê liệt ngắn; mục tiêu dính nước / **Bão lớn** $\to$ `1.25x` (lan điện `3` block gần nước!); khắc chế bom của **Deidara** (`1.50x`).
  - **Thổ (`earth`):** Tạo lá chắn / Absorption; hang sâu $Y \le 55$ / **Địa chấn / Bão cát** $\to$ `1.15x`–`1.20x`.

#### E. Huyết Kế Kết Hợp, Đôi Mắt, Sage Mode & Bát Môn
1. **Mộc Độn (`mokuton` = Thổ + Thủy):** Trói cây, giáp gỗ, hồi máu nhẹ theo thời gian; giảm nhẹ cuồng nộ Vĩ Thú!
2. **Băng Độn (`hyoton` = Phong + Thủy):** Đóng băng mặt nước tạm thời, bắn kim băng làm chậm mạnh (`+25%` dmg trong **Bão tuyết**!).
3. **Dung Độn (`yoton` = Hỏa + Thổ):** Cầu dung nham bỏng mạnh (`+30%` dmg trong **Núi lửa phun trào**!).
4. **Sharingan (1$\to$2$\to$3 phẩy $\to$ Mangekyo $\to$ EMS):** Tiến hóa dần (`30` kill $\to$ `80` kill $\to$ `1` Boss+Jonin $\to$ dùng *Huyết Nhãn Chi Tinh* drop từ Itachi/Obito). Tốn `2` Chakra/s, `Night Vision`, `Speed I/II`, xuyên **Sương mù**, giảm CD `10%`$\to$`25%`, né projectile `10%`$\to$`20%` (qua `world.beforeEvents.entityHurt`).
5. **Byakugan:** Tốn `2` Chakra/s, `Night Vision`, **xuyên Sương Mù & Bão Cát**, quét quặng/rương/quái bán kính `24` block qua Actionbar mỗi `2s`.
6. **Rinnegan (End-game):** Mở khi đạt Kage + hạ Boss Pain (dùng *Mắt Rinnegan Cổ*); mở `Shinra Tensei` & `Bansho Ten'in`.
7. **Tiên Nhân Thuật (Sage Mode — Cóc / Rắn):** Ngồi đứng yên `3s` ngoài trời (thấy bầu trời — không dùng khi đang có **Bão cát / Bão tuyết** trừ khi đã thuần thục!); duy trì `30s`, `+40%` dmg Jutsu, `Strength II`, `Resistance I`, `Regeneration I`, tăng `30%` bán kính chiêu.
8. **Bát Môn Độn Giáp (Môn 1 $\to$ 8):** Tăng dần sức mạnh vật lý/tốc độ; Môn 7 mở **Trú Hổ (`naruto:hirudora`)**; Môn 8 bùng nổ `20s` rồi tụt về `0.5` tim + Kiệt sức nặng (hoặc chết ở Hardcore).

#### F. Susanoo 4 Cấp Độ & 4 Biến Thể Độc Quyền (Shisui / Itachi / Sasuke / Madara)
- **Điều kiện mở khóa:** Đạt **Mangekyo Sharingan** (hoặc **Rinnegan** của Madara); dùng **`naruto:susanoo_essence`** (hoặc chọn nhánh khi mở EMS) để định danh `naruto:susanoo_variant`.
- **4 Cấp độ tiến hóa (`naruto:susanoo_stage`):**
  1. **Cấp 1 — Khung Xương (Ribcage | Jonin+):** Tốn `4` Chakra/s | Bền `120` HP. Giảm `40%` sát thương nhận vào (qua `entityHurt` beforeEvent), miễn đẩy lùi nhẹ. Hạt/model vòng xương bao quanh thân.
  2. **Cấp 2 — Bán Thân (Armored | Jonin+):** Tốn `7` Chakra/s | Bền `220` HP. Giảm `60%` dmg, chặn đạn thường `<5` dmg, mở đòn quét tay `5` block.
  3. **Cấp 3 — Toàn Thân (Full Body | ANBU+):** Tốn `10` Chakra/s | Bền `360` HP. Mở **vũ khí đặc trưng** bên dưới; tăng tích tụ `ms_strain` nhanh hơn nếu chưa có **EMS**.
  4. **Cấp 4 — Toàn Chân Thể (Perfect Susanoo | Kage + EMS/Rinnegan | `susanoo_perfect_enabled`):** Tốn `14` Chakra/s | Bền `550` HP | Thời lượng tối đa `25s` | CD `90s`. Người chơi cưỡi entity **`naruto:susanoo_avatar`** (cao `6`–`8` block — gọn, mượt Mobile!), bay lướt nhẹ (`Slow Falling` + nhảy cao), chém sóng gió/năng lượng tầm `14` block (`28` dmg, tôn trọng `ALLOW_BLOCK_DESTRUCTION = false`).
- **4 Biến thể Độc quyền (`naruto:susanoo_variant`):**

| Biến thể | Mã | Màu chủ đạo | Vũ khí & Tuyệt kỹ riêng (Cấp 3–4) | Điểm mạnh & Điểm yếu cân bằng |
|---|---|---|---|---|
| **Shisui** | `shisui` | Xanh ngọc lục bảo (`#1ED760`) | **Mũi Khoan Lục Bảo (*Tsukumo*):** Bắn loạt kim năng lượng xanh xuyên giáp tốc độ cao + **Kotoamatsukami** (CD `180s`: làm mob/Boss nhỏ quay ngược phe đánh địch `6s`; PvP đảo hướng/khống chế ngắn `2.5s`!). | Nhanh & cơ động nhất 4 bản; giáp khiên thấp hơn Madara/Itachi (`-15%` `susanoo_hp`). |
| **Itachi** | `itachi` | Đỏ cam (`#FF5A1F`) | **Kiếm Totsuka** (chặn hồi máu qua `world.beforeEvents.entityHeal` trong `3s`, kết liễu quái thường $<15\%$ HP) + **Khiên Yata** (đỡ **mặt trước** giảm `80%` dmg Nhẫn thuật & đạn!) + **Yasaka Magatama**. | Phòng thủ mặt trước tuyệt đối, **nhưng hở sau lưng** (đánh móc lưng gây đủ `100%` dmg!). |
| **Sasuke** | `sasuke` | Tím Indigo (`#8A2BE2`) | **Cung Tên Enton (*Kagutsuchi*):** Mũi tên lửa đen **Amaterasu** bắn xa `22` block gây cháy tím bền bỉ; ở Cấp 4 mở **Indra's Arrow** cộng hưởng Lôi Độn (`+20%` dmg khi kết hợp Chidori/trời mưa bão). | Tầm bắn xa & dồn dmg đơn mục tiêu mạnh nhất; dễ bị áp sát phá giáp khi đang kéo cung. |
| **Madara** | `madara` | Xanh lam đậm (`#1D4ED8`) | **Tứ Thủ Song Kiếm:** Chém quét rộng $180^\circ$ (`7`–`14` block). Khi có **Rinnegan** + Cấp 3–4, mở **Tengai Shinsei** (gọi thiên thạch rơi có vòng cảnh báo đỏ `2s`, hố tạm tự hoàn trả nếu không cho phá block!). | Bền & đánh lan mạnh nhất (`+20%` `susanoo_hp`); tốn Chakra cao hơn `+15%` & chạy chậm hơn Cấp 1–2. |

- **Cách khắc chế Susanoo (chống lỗi quá bá trong PvP):**
  - Đòn **Bát Môn (Môn 7+)**, **Bijuudama**, **Lôi/Thủy xuyên giáp mạnh**, hoặc **đánh sau lưng** (đặc biệt với Itachi/Madara) rút mạnh `susanoo_hp`. Khi `susanoo_hp <= 0`, giáp vỡ thành mảnh pha lê màu biến thể + CD `15s` mới bật lại được!

#### G. Uế Thổ Chuyển Sinh (`Edo Tensei` — Cấm Thuật Triệu Hồi & Khắc Chế)
- **Tôn chỉ thích nghi Minecraft:** **KHÔNG** hiến tế người chơi (chống toxic/phá server!). Có nút bật/tắt `naruto:edo_enabled` trong Menu Admin.
- **Quy trình mở khóa & thu thập linh hồn (Data-driven trong `scripts/edo/`):**
  1. Chế tạo hoặc mua **`naruto:dna_extractor`** (Ống Mẫu Sinh Học) $\to$ rút **`naruto:dna_sample`** khi đánh bại **Boss Akatsuki**, **Vĩ Thú Jinchuriki**, hoặc mở rương cổ tại Đền Phong Ấn/Hang Ổ Akatsuki (mỗi người chơi lưu tối đa `3` linh hồn vào `naruto:edo_roster`).
  2. Chế tạo **`naruto:edo_scroll`** (Cuộn Uế Thổ — cần `naruto:chakra_paper`, `minecraft:soul_sand`, `minecraft:bone_block`, `naruto:chakra_crystal`, vật phẩm Boss hiếm / Chợ Đen).
  3. **Vật chứa sinh học hợp lệ (phi-người-chơi):** Một con **`white_zetsu`**, `zombie`, hoặc `skeleton` còn **$<30\%$ HP** đứng trong bán kính `5` block (lúc thi triển có vòng trận pháp xám trên đất `2s`).
- **Tướng Uế Thổ hỗ trợ sẵn (Template):** Các phiên bản tái sinh từ Boss đã hạ (*Edo Itachi, Edo Deidara, Edo Sasori, Edo Kakuzu, Edo Nagato, Edo Kisame, Edo Hidan, Edo Zetsu*) + tướng huyền thoại hiếm (*Edo Minato, Edo Tobirama, Edo Hashirama, Edo Madara* — mở qua Đền Cổ/nhiệm vụ cuối!).
- **Cơ chế hoạt động & Giới hạn cân bằng:**
  - Tối đa **`1` entity `naruto:edo_ninja` hoạt động/người chơi** (tránh lag Mobile & spam PvP!). Entity dùng `minecraft:pushable_by_block` (không bị người chơi đẩy lung tung).
  - Duy trì Uế Thổ **khóa tạm `15%` Max Chakra (`naruto:chakra_reserved`)**; thu hồi bằng chuột phải cuộn/giải thuật để mở lại `100%` Chakra.
  - **Tái tạo giấy tro (`edo_regen`):** Tự hồi `10%` HP mỗi `3s`. Nếu HP tụt về `0`, không chết ngay mà **tan rã thành mảnh giấy tro nằm ngủ `15s`** rồi hồi sinh lại (can thiệp sạch qua `world.beforeEvents.entityHurt` / `entityHeal`).
  - **3 Cách khắc chế hoàn toàn (Đúng nguyên tác!):**
    1. Kết liễu / đánh trúng khi HP ngủ đông bằng **Phong Ấn Thuật** (`naruto:seal_bind`, **Kiếm Totsuka** của Itachi, `naruto:bijuu_seal_scroll`) $\to$ **Giải trừ hoàn toàn!**
    2. Đốt bởi **Amaterasu / Dung Độn / Bijuudama** $\to$ giảm `80%` tốc độ tái tạo trong `8s` (cắt qua `world.beforeEvents.entityHeal`).
    3. Hạ gục hoặc buộc giải ấn **Người thi triển (Caster)**.
  - **Rủi ro Phản Chủ (Edo Backfire):** Nếu người thi triển dưới Rank `Kage` mà gọi tướng cấp Kage/Madara/Hashirama, có **`20%` tỉ lệ đứt khế ước sau `30s`** $\to$ Uế Thổ tự giải trói biến thành Boss trung lập đánh cả chủ nhân!

---

### 5. BÁCH KHOA TOÀN THƯ NHẪN THUẬT (45+ KỸ NĂNG CHI TIẾT)

> **Quy ước:** Cấu trúc **Data-driven registry** trong `scripts/jutsus/` dùng chung các helper (projectile, cone, AOE, temporary block restore có kiểm tra `Block.hasComponent(...)`, raycast).

#### A. Hỏa Độn (`fire`)
1. `naruto:fireball_jutsu` (**Hào Hỏa Cầu**) — `35` Chakra | `6s` CD | Học viên/Genin: Cầu lửa (`3x3`), `10` dmg + cháy `4s` (sưởi ấm vùng `5` block trong Bão tuyết!).
2. `naruto:phoenix_flower` (**Phượng Tiên Hỏa**) — `30` Chakra | `7s` CD | Genin: `5` cầu lửa nhỏ hình quạt (`4` dmg/cầu).
3. `naruto:majestic_flame` (**Hào Hỏa Diệt Khước**) — `65` Chakra | `14s` CD | Jonin: Sóng lửa hình nón dài `10` block, `16` dmg + cháy `6s`.
4. `naruto:ash_pile_burning` (**Hôi Tích Thiêu**) — `40` Chakra | `10s` CD | Chunin: Mây tro bán kính `5` block gây `Blindness` `3s`, sau `1.5s` tự nổ `12` dmg.

#### B. Thủy Độn (`water`)
5. `naruto:water_dragon` (**Thủy Long Đạn**) — `40` Chakra | `7s` CD | Genin: Rồng nước bắn thẳng `14` block, `11` dmg + knockback + dập lửa.
6. `naruto:water_wall` (**Thủy Trận Bích**) — `30` Chakra | `10s` CD | Genin: Dựng tường nước tạm `5x3` trong `6s` chắn đạn/lửa/mưa đá lửa.
7. `naruto:water_prison` (**Thủy Lao Thuật**) — `50` Chakra | `14s` CD | Chunin: Bọc mục tiêu gần ($\le 6$ block) trong nước `4s` (`2s` PvP).
8. `naruto:great_waterfall` (**Đại Bạo Thủy Xung Ba**) — `70` Chakra | `16s` CD | Jonin: Quét sóng rộng `7` block, `15` dmg + Slowness.

#### C. Phong Độn (`wind`)
9. `naruto:wind_blade` (**Phong Đao**) — `28` Chakra | `5s` CD | Genin: Lưỡi gió bay nhanh xuyên mục tiêu đầu, `8` dmg.
10. `naruto:great_breakthrough` (**Đại Đột Phá**) — `35` Chakra | `8s` CD | Genin: Thổi văng quái, phản đạn mũi tên/Shuriken, đẩy Hidan khỏi vòng nghi lễ, **và phá lõi Lốc xoáy!**
11. `naruto:vacuum_wave` (**Chân Không Ba**) — `48` Chakra | `11s` CD | Chunin: Chém cung gió $120^\circ$ bán kính `7` block, `12` dmg xuyên giáp.
12. `naruto:rasenshuriken` (**Phong Độn: Loạn Lý Thủ Lý Kiếm**) — `95` Chakra | `20s` CD | Jonin + Rasengan + Wind: Phi tiêu Chakra nổ xoáy bán kính `6` block, `26` dmg liên hoàn (`+30%` ở Sage Mode!).

#### D. Lôi Độn (`lightning`)
13. `naruto:chidori` (**Chidori / Lôi Thiết**) — `50` Chakra | `10s` CD | Chunin: Tụ sét `4s` (`Speed II`), đòn cận chiến tiếp theo xuyên giáp `16` dmg (vô hiệu hóa bom đất sét Deidara!).
14. `naruto:chidori_stream` (**Thiên Điểu Lưu**) — `55` Chakra | `13s` CD | Jonin: Xả vòng điện bán kính `5` block, `12` dmg + tê liệt `2s`.
15. `naruto:lightning_clone` (**Lôi Độn Phân Thân**) — `50` Chakra | `16s` CD | Chunin: Phân thân chết nổ sét `10` dmg + choáng `2s`.
16. `naruto:black_lightning` (**Hắc Lôi: Báo Đen**) — `75` Chakra | `18s` CD | ANBU: Báo sét đen lướt mặt đất tìm mục tiêu trong `12` block, `20` dmg.

#### E. Thổ Độn (`earth`)
17. `naruto:earth_wall` (**Thổ Lưu Bích**) — `35` Chakra | `11s` CD | Genin: Dựng tường đá tạm `5x3x1` (`8s`), tự hoàn trả block gốc; chắn tốt bão cát/đá lửa.
18. `naruto:swamp_underworld` (**Nham Túc Chi Thuật**) — `45` Chakra | `13s` CD | Chunin: Bùn lầy `5x5` tạm thời (`Slowness IV`, chìm nhẹ `6s`).
19. `naruto:hiding_in_earth` (**Thổ Trung Ánh Ngư**) — `30` Chakra | `12s` CD | Chunin: Tàng hình/lặn đất an toàn `3s` (tránh ngạt).
20. `naruto:earth_dragon_bomb` (**Thổ Long Đạn**) — `50` Chakra | `12s` CD | Jonin: Bắn liên tiếp `4` khối đá năng lượng (`5` dmg/viên + knockback).

#### F. Nhẫn Thuật Chung, Không Thời Gian & Cấm Thuật
21. `naruto:rasengan` (**Rasengan**) — `45` Chakra | `8s` CD | Genin/Chunin: `15` dmg + đẩy lùi xa.
22. `naruto:giant_rasengan` (**Đại Ngọc Rasengan**) — `75` Chakra | `14s` CD | Jonin: `22` dmg, bán kính `4` block.
23. `naruto:shadow_clone` (**Kage Bunshin**) — `50` Chakra | `15s` CD | Genin: Gọi `2` phân thân (`3` với Uzumaki) tồn tại `30s`.
24. `naruto:shunshin` (**Thuấn Thân**) — `20` Chakra | `4s` CD | Học viên: Dịch chuyển raycast an toàn $\le 10$ block.
25. `naruto:substitution` (**Thế Thân - Kawarimi**) — `25` Chakra | `18s` CD | Học viên: Chặn đòn mạnh ($\ge 6$ dmg) qua `world.beforeEvents.entityHurt`, đổi chỗ bằng **`minecraft:oak_log`** ra sau kẻ đánh.
26. `naruto:hiraishin` (**Phi Lôi Thần**) — `30` Chakra | `5s` CD | Jonin/ANBU: Dịch chuyển tới `naruto:kunai_hiraishin` đã cắm.
27. `naruto:summoning_jutsu` (**Thông Linh**) — `70` Chakra | `45s` CD | Chunin+: Gọi Cóc / Rắn / Nhẫn Khuyển.
28. `naruto:seal_bind` (**Phong Ấn Tỏa**) — `55` Chakra | `16s` CD | Uzumaki / ANBU: Khóa `3s` dùng Jutsu/hồi phục của Boss/người chơi & **giải trừ Edo Tensei**!

#### G. Thể Thuật, Ảo Thuật & Y Thuật
29. `naruto:lion_barrage` (**Sư Tử Liên Đạn**) — `25` Chakra | `7s` CD | Hất tung rồi dậm đất (`11` dmg).
30. `naruto:eight_gates_toggle` (**Bát Môn Độn Giáp**) — Chuyển Môn `1`$\to$`8`.
31. `naruto:hirudora` (**Trú Hổ** — Môn 7+) — `80` Chakra | `18s` CD | Sóng xung kích trắng (`24` dmg, **phá mạnh `susanoo_hp`**!).
32. `naruto:gentle_fist_64` (**Bát Quái Lục Thập Tứ Chưởng** — Hyuga) — `45` Chakra | `12s` CD | Rút `40` Chakra + khóa skill địch `2s`.
33. `naruto:hell_viewing` (**Nại Lạc Kiến**) — `35` Chakra | `12s` CD | `Blindness`/`Darkness`/`Nausea` `5s` (`2.5s` PvP).
34. `naruto:kai_release` (**Giải Thuật - Kai**) — `15` Chakra | `6s` CD | Xóa Ảo thuật/Mù/Chậm nhẹ (và thu hồi Edo đang triệu hồi).
35. `naruto:mystical_palm` (**Chưởng Tiên Thuật**) — `35` Chakra | `10s` CD | Hồi `+6` máu (tăng theo `stat_med`).
36. `naruto:hundred_healings` (**Bách Hào Chi Thuật**) — `60s` CD | `Regeneration III` `15s` + tăng dmg tay.

#### H. Chiêu Độc Quyền Huyết Kế / Susanoo / Edo Tensei / Gia Tộc / Vĩ Thú
37. `naruto:amaterasu` (**Amaterasu** — Mangekyo) | 38. `naruto:tsukuyomi` (**Tsukuyomi** — Mangekyo)
39. `naruto:shinra_tensei` (**Thần La Thiên Chinh** — Rinnegan) | 40. `naruto:bansho_tenin` (**Vạn Tượng Thiên Dẫn** — Rinnegan)
41. `naruto:wood_prison` (**Mộc Độn: Tứ Trụ Lao**) | 42. `naruto:ice_mirror` (**Băng Độn: Ma Kính**) | 43. `naruto:lava_orb` (**Dung Độn: Hỏa Viêm Cầu**)
44. **Susanoo:** `naruto:susanoo_toggle` (chuyển cấp `1`$\to$`4`) & `naruto:susanoo_skill` (Tsukumo/Kotoamatsukami, Totsuka/Yasaka, Kagutsuchi/Indra Arrow, Song Kiếm/Tengai Shinsei tùy biến thể!).
45. **Edo Tensei:** `naruto:edo_tensei_cast` (triệu hồi từ `edo_roster` + vật chứa mob yếu) & `naruto:edo_release` (thu hồi giải khóa Chakra).
46. **6 chiêu tộc:** `shadow_possession`, `expansion_punch`, `mind_disturb`, `insect_swarm`, `fang_over_fang` *(tùy chọn bổ trợ `minecraft:kinetic_weapon`)*, `bone_dance`.
47. **Chiêu Vĩ Thú (`naruto:bijuudama` & chiêu riêng từng Đuôi):** Tự động mở khóa vào Slot đặc biệt khi biến hình Jinchuriki Cấp `2`–`3`!

---

### 6. BÁCH KHOA VẬT PHẨM, VŨ KHÍ, THẤT KIẾM, GIÁP, NHẪN & VẬT PHẨM THIÊN TAI

#### A. Vũ khí Cơ bản & Nhẫn cụ (`format_version: "1.26.10"`)
| Tên | Identifier | Loại | Thông số / Hiệu ứng | Cách sở hữu |
|---|---|---|---|---|
| **Kunai / Kunai Chakra** | `naruto:kunai`, `chakra_kunai` | Cận chiến | `5` dmg / `8` dmg (`+3` tốn `2` Chakra) | Craft / Shop `50 Ryo` |
| **Kunai Phi Lôi Thần** | `naruto:kunai_hiraishin` | Ném / Đánh dấu | Lưu tối đa `3` dấu dịch chuyển | Thợ rèn / Boss / Craft |
| **Shuriken / Phong Ma Shuriken** | `naruto:shuriken`, `fuma_shuriken` | Tầm xa | `4` dmg / `9` dmg **boomerang xuyên mục tiêu** | Craft / Shop |
| **Senbon** | `naruto:senbon` | Tầm xa (stack 32) | `2` dmg + `Poison I` (`3s`) + `Slowness I` | Craft / Sasori / Sát thủ |
| **Bùa Nổ / Chông Sắt / Bom Khói / Bom Sáng** | `paper_bomb`, `makibishi`, `smoke_bomb`, `flash_bomb` | Chiến thuật | Nổ `14` dmg (không phá nhà), bẫy chậm, tàng hình, mù | Craft / Konan / Shop |
| **Lưỡi Hái 3 Lưỡi (Hidan)** | `naruto:hidan_scythe` | Cận/Tầm trung | `11` dmg, kéo nhẹ mục tiêu + đánh dấu chảy máu `3s` | **Boss Hidan** |
| **Bình Độc Cổ (Sasori)** | `naruto:sasori_poison_flask` | Tiêu hao/Phủ vũ khí | Tẩm độc `Poison II` cho vũ khí cận chiến trong `45s` | **Boss Sasori** |

#### B. Thất Kiếm Sương Mù & Vũ Khí Huyền Thoại (`unbreakable: true` tùy chọn)
- `naruto:samehada` (`11` dmg): Hút `+8` Chakra/hit (đầy $\to$ hồi máu nhẹ). Drop: **Kisame**.
- `naruto:kubikiribocho` (`13` dmg): Chảy máu + tự hồi độ bền khi hạ mob.
- `naruto:hiramekarei` (`10` dmg): Chuột phải tốn `25` Chakra bắn sóng `14` dmg xuyên giáp.
- `naruto:kiba_blade` (`10` dmg): `+4` dmg Lôi khi trời mưa / **Bão lớn** / nước (`storm_iron_ingot` tăng cấp!).
- `naruto:nuibari` (`9` dmg): Xuyên đường thẳng `4` block + `Slowness II`.
- `naruto:shibuki` (`10` dmg): Đòn đánh mỗi `3s` kích nổ bùa `8` dmg nhỏ (không phá nhà).
- `naruto:kabutowari` (`12` dmg): Phá khiên (`Shield`) ngay + mạnh trước giáp dày.
- `naruto:kusanagi` (`11` dmg): Cộng hưởng `Chidori` (`+15%` dmg).
- `naruto:gunbai` (`9` dmg): Giữ thế đỡ phản ngược projectile (kể cả Hào Hỏa Cầu).
- `naruto:bone_sword` (`9` dmg): Triệu hồi bởi tộc Kaguya (`60s`).

#### C. Bộ 10 Nhẫn Akatsuki & Bảo Vật Boss
| Mã nhẫn | Identifier | Thành viên rơi | Buff nội tại khi giữ/đeo |
|---|---|---|---|
| **Linh (零)** | `naruto:ring_rei` | Pain | `+10%` dmg Nhẫn thuật |
| **Thanh (青)** | `naruto:ring_sei` | Deidara | `+15%` dmg Bùa nổ / Bom |
| **Bạch (白)** | `naruto:ring_byaku` | Konan | Giảm `25%` dmg rơi + miễn nổ nhẹ |
| **Chu (朱)** | `naruto:ring_shu` | Itachi | `+12%` dmg Hỏa Độn & Kháng Ảo thuật |
| **Huyền (玄)** | `naruto:ring_gen` | Zetsu | Hồi máu nhẹ ban ngày trên cỏ |
| **Tam (三)** | `naruto:ring_san` | Hidan | `+8%` hút máu nhẹ cận chiến |
| **Bắc (北)** | `naruto:ring_hoku` | Kakuzu | `+15%` Ryo rơi ra từ mọi mob |
| **Nam (南)** | `naruto:ring_nan` | Kisame | `+15%` dmg Thủy Độn + bơi nhanh |
| **Ngọc (玉)** | `naruto:ring_gyoku` | Sasori | Miễn nhiễm `Poison I` |
| **Không (空)** | `naruto:ring_ku` | Chợ Đen / Boss ẩn | `-8%` tiêu hao Chakra |
- *Sưu tầm đủ 10 Nhẫn:* Mở danh hiệu **Thủ Lĩnh Akatsuki** + nâng cấp **Áo choàng Akatsuki Hoàng Kim** (`+20%` dmg Jutsu, aura đỏ vàng).

#### D. Quặng, Nguyên liệu Thiên Tai, Susanoo, Edo Tensei, Vĩ Thú, Thức ăn & Giáp Set Bonus
- **Quặng & Thiên tai:** `naruto:chakra_ore` & `deepslate_chakra_ore` (`Y=-48` đến `32`), `chakra_shard`, `chakra_crystal`, `chakra_iron_ingot`, `ninja_cloth`, `chakra_paper` (**Giấy quỳ kiểm tra nguyên tố**).
  - Rơi trong Thiên tai: `naruto:frost_chakra_shard` (**Bão tuyết** — chế giáp chống lạnh!), `naruto:wind_core` (**Lốc xoáy** — chế quạt/cuộn Phong!), `naruto:volcanic_chakra_crystal` (**Núi lửa** — chế Dung Độn/vũ khí lửa!), `naruto:storm_iron_ingot` (**Bão dông** — rèn Kiba!).
- **Vật phẩm Cấm Thuật, Susanoo, Vĩ Thú & Akatsuki:**
  - `naruto:susanoo_essence` (chọn hoặc đổi nhánh biến thể Susanoo: Shisui/Itachi/Sasuke/Madara; rơi từ Boss Uchiha / Đền Cổ / Chợ Đen).
  - `naruto:edo_scroll` (Cuộn Uế Thổ — quản lý `edo_roster` & triệu hồi `naruto:edo_ninja`), `naruto:dna_extractor` (ống lấy mẫu sinh học), `naruto:dna_sample` (lưu ID linh hồn cụ thể trong lore/tên).
  - `naruto:bijuu_seal_scroll` (phong ấn Vĩ thú khi còn $\le 10\%$ HP / giải trừ **Edo Tensei**!), `naruto:bijuu_release_scroll` (giải ấn đổi con khác), `naruto:blood_eye_essence` (EMS), `naruto:ancient_rinnegan` (rơi cực hiếm từ Pain), `naruto:obito_mask` (cho phép *Kamui Né ngắn* `1s` mỗi `25s`!), `naruto:akatsuki_compass` (dò hướng công trình/Boss/Vĩ thú gần nhất — kết hợp `world.containsBiomes(...)`!), `naruto:weather_charm` (**Bùa Thiên Thời** — Admin/Kage gọi hoặc dập tắt thiên tai!).
- **Thức ăn & Thuốc:** `ichiraku_ramen`, `ramen_special`, `dango`, `chakra_pill` (CD `20s`, spam 3 viên dính `Nausea`), `blood_pill`, `akimichi_pills` (Xanh/Vàng/Đỏ).
- **Giáp Set Bonus:** Học viên/Genin, **Jonin** (kháng `15%` đạn + chống lạnh tốt hơn!), **ANBU** (mặt nạ ANBU **chống hít tro độc Núi lửa & giảm mù Bão cát!**), **Akatsuki**, **Hokage/Kage**, **Giáp Chiến Quốc**, **Băng trán 6 Làng**.

---

### 7. HỆ THỐNG TIỀN TỆ (RYO), SHOP, NHIỆM VỤ & KỲ THI THĂNG CẤP

- **Kinh tế Ryo:** Bandit `10–20`, Rogue `25–45`, Zetsu/Sát thủ `40–70`, Nhiệm vụ D (`100`) $\to$ C (`250`) $\to$ B (`500`) $\to$ A (`900`) $\to$ S (`1500`), Boss Akatsuki (`800–1600 Ryo`, riêng Kakuzu thưởng cao hơn!), Vĩ Thú (`1500 Ryo`). Có thể rút/nạp `naruto:ryo_coin_1/10/100` để trade P2P.
- **Nhiệm vụ D$\to$S:** D (thu gỗ/lúa mì/diệt zombie), C (Bandit/Rogue), B (đào `chakra_crystal`/hạ sát thủ), A (Bạch Zetsu/lấy `blaze_rod` Nether/vật phẩm thiên tai!), S (hạ `1` Boss Akatsuki hoặc khống chế Vĩ Thú).
- **Kỳ thi Thăng cấp (Chunin/Jonin):** Đấu an toàn với `naruto:exam_proctor`; dùng `world.beforeEvents.entityHurt` chặn đòn kết liễu — ai xuống `10%` HP trận dừng ngay (không giết mất đồ).

---

### 8. ĐẦY ĐỦ 10 BOSS AKATSUKI (3 PHASE + CƠ CHẾ RIÊNG)

Tất cả Boss dùng chung khung **Bossbar riêng + 3 Phase** (Phase 1: `100%`–`65%`; Phase 2: `65%`–`30%` tăng tốc/gọi phụ tá; Phase 3: `<30%` tung tuyệt kỹ có **vòng cảnh báo đỏ `1.5s` trên mặt đất** để kịp Thuấn thân né!), dùng `minecraft:pushable_by_block` (không dùng `minecraft:pushable`!), và đều có tỉ lệ rơi **`naruto:dna_sample`** khi dùng `dna_extractor`:

| # | Boss | Identifier | HP | Đặc trưng Chiến đấu & Cách Khắc Chế | Drop Chính |
|---|---|---|---|---|---|
| 1 | **Pain (Lục Đạo)** | `naruto:boss_pain` | `500` | `Shinra Tensei` + `Bansho Ten'in`; Phase 2 gọi 2 đạo phụ (hút Chakra / bắn tên lửa); Phase 3 **Địa Bộc Thiên Tinh** (dựng khối đá bay tạm trên không rồi tự hoàn trả!). | `ring_rei`, `ancient_rinnegan` (hiếm), `akatsuki_fabric` |
| 2 | **Konan** | `naruto:boss_konan` | `340` | Bay tầm thấp, hóa bầy giấy né đòn; Phase 3 trải **sàn Bùa Nổ tạm** (cảnh báo `1.5s`, không phá nền nhà!). | `ring_byaku`, `paper_bomb x16` |
| 3 | **Itachi Uchiha** | `naruto:boss_itachi` | `360` | Phượng Tiên Hỏa, `Tsukuyomi` (tối ngắn), `Amaterasu`; Phase 2 phân thân quạ; Phase 3 **Susanoo Đỏ Cam** (giảm `50%` dmg mặt trước $\to$ Thuấn thân đánh sau lưng!). | `ring_shu`, `blood_eye_essence`, `susanoo_essence` (hiếm) |
| 4 | **Kisame Hoshigaki** | `naruto:boss_kisame` | `420` | Cầm **Samehada** (hút `12` Chakra/hit!), Đại Bạo Thủy; Phase 3 **Thủy Lao Giao Vũ** (vòm nước bán kính `10` block tự hoàn trả sau `12s`!). | `ring_nan`, `samehada` (hiếm) |
| 5 | **Deidara** | `naruto:boss_deidara` | `300` | Cưỡi chim đất sét bay cao `4–8` block thả bom C1/C2. Phase 3 đếm ngược `5s` **C0 Tự Bộc** (chạy xa `12` block!). **Khắc tinh:** Lôi Độn (`1.5x` dmg, tắt bom!). | `ring_sei`, `paper_bomb x8` |
| 6 | **Sasori** | `naruto:boss_sasori` | `340` | Phase 1 giáp rối *Hiruko* (bắn Senbon độc); Phase 2 lộ bản thể + *Thiết Sa Đệ Tam Kazekage*; Phase 3 **Bách Cơ Thao Diễn** (gọi đàn rối nhỏ). | `ring_gyoku`, `sasori_poison_flask`, `senbon x16` |
| 7 | **Hidan** | `naruto:boss_hidan` | `300` | Đánh trúng lấy mẫu máu (`blood_marked`) rồi vẽ **Vòng Tròn Nghi Lễ** đỏ trên đất: đứng trong vòng phản `40%` dmg ngược lại người chơi (qua `entityHurt` beforeEvent)! **Cách giải:** Dùng Phong Độn/knockback **đẩy Hidan ra khỏi vòng tròn!** | `ring_san`, `hidan_scythe` |
| 8 | **Kakuzu** | `naruto:boss_kakuzu` | `440` | **5 Trái Tim (`5/5` $\to$ `1/5`):** Có `4` mặt nạ nguyên tố (Hỏa/Lôi/Phong/Thủy) bay quanh. Phá từng mặt nạ để tước vĩnh viễn chiêu nguyên tố đó & rơi thưởng Ryo mỗi lần vỡ tim! | `ring_hoku`, **500–800 Ryo bonus** |
| 9 | **Zetsu (Hắc & Bạch)** | `naruto:boss_zetsu` | `290` | Bạch Zetsu phân thân + hút Chakra; Hắc Zetsu lặn đất miễn dmg tạm rồi trồi lên trói chân. Có thể spawn tự nhiên hiếm tại hang/rừng tối. | `ring_gen`, `chakra_essence` |
| 10 | **Obito Uchiha (Tobi)** | `naruto:boss_obito` | `430` | **Cơ chế Kamui (Hư Hóa):** Mỗi `6s` có `2.5s` lấp lánh tím/xám (`ev.cancel = true` trong `entityHurt` $\to$ `0` dmg!). Phải canh lúc hiện hình tung chiêu Hỏa/xích sắt để phản đòn! | `obito_mask`, `blood_eye_essence` |

- **Triệu hồi/Gặp gỡ:** Qua `naruto:akatsuki_summon_scroll` (chọn Boss muốn khiêu chiến), tìm **Hang Ổ Akatsuki**, hoặc tỉ lệ xuất hiện đặc biệt trong đêm **Huyết Nguyệt**.

---

### 9. ĐẦY ĐỦ 9 VĨ THÚ (BIJUU 1 $\to$ 9 ĐUÔI) & HỆ THỐNG JINCHURIKI

Tất cả Vĩ Thú xây dựng **Data-driven** trong `scripts/bijuu/`:
- **Tìm & Phong ấn:** Xuất hiện hiếm như Wild Bijuu Boss ở Biome đặc trưng (hoặc triệu hồi qua Đền Vĩ Thú). Khi hạ HP xuống $\le 10\%$, dùng **`naruto:bijuu_seal_scroll`** để kết nạp thành **Jinchuriki** (`UNIQUE_BIJUU` tùy chọn server).
- **3 Cấp độ Biến hình Jinchuriki:**
  1. **Cấp 1 — Áo Choàng Chakra (1–3 Đuôi):** Tốn Chakra duy trì, tăng tốc độ/dmg/hồi máu nhẹ.
  2. **Cấp 2 — Trạng Thái Bán Vĩ Thú (V2):** Giáp/dmg rất cao, mở **Vĩ Thú Ngọc Nhỏ (`mini_bijuudama`)**; nếu `bijuu_bond < 100`, tăng thanh *Cuồng nộ (`bijuu_rage`)* (đầy `100` mất kiểm soát tạm `5s`, gây `Nausea` & đánh lan!).
  3. **Cấp 3 — Hoàn Chỉnh / Link Mode:** Cần Rank `Kage` (hoặc `Jonin`+Uzumaki) + thắng *Thử thách Nội Tâm* đạt `bijuu_bond = 100`. Không cuồng nộ, hào quang rực rỡ, mở **Bijuudama Chuẩn**!

| Đuôi | Vĩ Thú | Mã | Biome Xuất Hiện | Nguyên Tố / Thiên Tai Cộng Hưởng | Nội Tại Jinchuriki & Tuyệt Kỹ Riêng |
|---|---|---|---|---|---|
| **1** | **Shukaku** | `1` | Desert / Badlands | Phong + Thổ (**Bão cát**) | Đứng trên cát nhận giáp tự nhiên + giảm rơi; chiêu: *Luyện Không Đạn* & *Sa Bạo Tống Táng*. |
| **2** | **Matatabi** | `2` | Dark Forest / Savanna đêm | Hỏa Xanh | Lửa xanh đốt mạnh hơn, chạy nhanh/nhảy cao ban đêm; chiêu: *Thử Hỏa Viêm Đạn*. |
| **3** | **Isobu** | `3` | Ocean / Warm Ocean | Thủy (**Bão lớn**) | Thở dưới nước vĩnh viễn + bơi siêu nhanh; chiêu: *San Hô Chưởng* (tạo san hô tạm trói quái). |
| **4** | **Son Goku** | `4` | Mountain Peaks / Nether | **Dung Độn** (**Núi lửa**) | Miễn nhiễm hoàn toàn Lava & lửa + hồi Chakra nhanh trong Núi lửa; chiêu: *Cầu Dung Nham*. |
| **5** | **Kokuo** | `5` | Meadow / Snowy Slopes | **Phí Độn** (Hơi nước) | Chạy nhanh nhất 9 Vĩ Thú, húc xuyên phòng thủ; chiêu: *Hơi Nước Bộc Phá*. |
| **6** | **Saiken** | `6` | Swamp / Mangrove | Thủy (Axit) | Miễn nhiễm `Poison`, đòn đánh ăn mòn làm chậm địch; chiêu: *Bọt Xà Phòng Axit*. |
| **7** | **Chomei** | `7` | Jungle / High Hills | Phong (Côn trùng) | Miễn sát thương rơi + lướt nhẹ (`Slow Falling` + nhảy kép!); chiêu: *Lân Phấn Ẩn Thuật*. |
| **8** | **Gyuki** | `8` | Stony Shore / Canyon | Lôi + Thủy | Khi HP $<30\%$ tự phun mực gây `Blindness` thoát hiểm; chiêu: *Bát Vĩ Toàn Chuyển*. |
| **9** | **Kurama** | `9` | Deep Forest / Đền Phong Ấn | Hỏa + Phong | **`+50%` Max Chakra**, tự hồi máu cực nhanh, cảm nhận quái/địch tàng hình trong `16` block; chiêu: *Bijuudama Cực Đại* & *Kurama Link Mode*. |

---

### 10. HỆ THỐNG MÔI TRƯỜNG SINH ĐỘNG & 8 THIÊN TAI TỰ NHIÊN

#### A. Nguyên tắc Kỹ thuật & Cân bằng Minecraft 26.10
- **Cảnh báo sớm (`30s` trước):** Đổi sương mù/âm thanh từ từ + thông báo Actionbar/title nhẹ để người chơi kịp vào **nơi trú ẩn**.
- **Hệ thống Trú ẩn (`isSheltered(player)`):** Kiểm tra có ít nhất `1` block đặc phía trên đầu trong `8` block (mái nhà gỗ/đá, hang động) $\to$ giảm `80%`–`100%` tác hại của Bão tuyết, Bão lớn, Bão cát! (Tôn vinh lối chơi xây nhà sinh tồn!).
- **Tần suất dễ chịu:** Tự động xoay vòng mỗi `10`–`18` phút (Admin bật/tắt hoặc gọi bằng `/scriptevent naruto:disaster <id>` và `naruto:weather_charm`).
- **Tài nguyên Fog & Particle:** Khai báo chuẩn JSON trong `RP/fogs/` (`blizzard_fog.json`, `sandstorm_fog.json`, `mist_fog.json`, `volcanic_fog.json`, `blood_moon_fog.json`) và **luôn `pop` sạch fog** khi hết hạn/chuyển chiều! Tận dụng **static/colorized block light shading** mới của bản `26.10` cho đom đóm Chakra & hạt lửa núi lửa.
- **Hiệu ứng thường ngày (Ambient — không hại):** Cánh hoa anh đào/lá rơi quanh Làng Lá & Quán Ramen; **Đom đóm Chakra** bay lờ lững gần mạch quặng `chakra_ore` ban đêm (dẫn đường đi đào mỏ siêu đẹp!).

#### B. Chi Tiết 8 Hiện Tượng Thiên Tai
| # | Thiên tai | Mã | Biome & Thời lượng | Cơ chế, Cảnh báo & Trú ẩn | Cộng hưởng Nhẫn thuật / Phần thưởng |
|---|---|---|---|---|---|
| 1 | **Bão Tuyết** | `blizzard` | Snowy Plains, Ice Spikes (`90s`) | Hạt tuyết ngang + sương trắng + tiếng gió. Ở ngoài không gần nguồn nhiệt (Lửa trại/Đuốc/Lò nung trong `5` block) tăng `cold_level` $\to$ `Slowness` + rút `0.5` tim/`4s`. | **Băng Độn `+25%`**; Hỏa Độn sưởi ấm vùng `5` block (`10s`)! Rơi **`frost_chakra_shard`**. |
| 2 | **Bão Lớn / Mưa Dông** | `typhoon` | Plains, Forest, Ocean (`120s`) | `weather thunder`, gió giật đẩy nhẹ người ngoài trời, sét giáng xuống có **vòng cảnh báo trắng `1s`**. Tránh đứng dưới cây cao/trên biển. | **Lôi & Thủy `+25%`**; nạp năng lượng cho **Kiba** & rơi **`storm_iron_ingot`**. |
| 3 | **Lốc Xoáy** | `tornado` | Plains, Savanna, Desert (`60s`) | Spawn entity **`naruto:tornado_core`** cao `16` block ($\le 18$ hạt/tick), tự né Spawn/nhà. Hút xoay & hất tung mob/người gần `8` block (`2` dmg/s ở lõi). Không bóc mái nhà mặc định! | **Phong Độn `+30%`** — bắn `2` chiêu Phong Độn vào lõi để **dập tan lốc sớm** & nhận **`wind_core`** + XP! |
| 4 | **Núi Lửa Phun Trào** | `volcanic_eruption` | Mountain Peaks, Badlands, Nether (`75s`) | Rung màn hình nhẹ, trời đỏ cam, **mưa đá lửa** có vòng đỏ cảnh báo `1.5s` (tạo vũng `magma` tạm, tự hoàn trả sau `15s`!). Đứng ngoài hít tro bị chậm nếu không đeo **Mặt nạ ANBU**! | **Hỏa & Dung Độn `+30%`**, **Son Goku** miễn nhiễm! Rơi **`volcanic_chakra_crystal`**. |
| 5 | **Bão Cát** | `sandstorm` | Desert, Badlands (`90s`) | Sương vàng cam dày đặc, đẩy ngược hướng gió, hao stamina/đói nhanh hơn ngoài trời. Vào hang/nhà hoặc đeo Mặt nạ/Băng trán giảm ảnh hưởng! | **Thổ & Phong `+20%`**; **Shukaku** tăng tốc mạnh & dựng giáp cát. |
| 6 | **Sương Mù Làng Sương** | `hidden_mist` | Beach, Swamp, Taiga (`90s`) | Sương trắng đục hạn chế tầm nhìn; tăng spawn **Sát Thủ Sương Mù** & **Bạch Zetsu**. | **Byakugan / Sharingan** nhìn xuyên hoàn toàn! **Thủy `+15%`**, Thất Kiếm cường hóa nhẹ. |
| 7 | **Huyết Nguyệt** | `blood_moon` | Toàn thế giới (hiếm ban đêm `5–8%`) | Không ngủ qua đêm được; tiếng quạ kêu; quái mạnh hơn `+20%` nhưng **XP & Ryo `1.8x`**, tăng tỉ lệ gặp **Chợ Đen & Boss Akatsuki (Itachi/Obito/Zetsu)**. | **Uchiha & Nara `+15%`** sức mạnh / giảm tiêu hao Chakra. |
| 8 | **Địa Chấn** | `earthquake` | Đất liền / Hang động (`30s`) | `camerashake` nhẹ từng đợt, tiếng đá lăn, rơi sỏi cảnh báo nhẹ trong hang. | **Thổ `+20%`**; nứt tạm thời làm **lộ thêm `naruto:chakra_ore` thưởng** trong hang động! |

---

### 11. TÍCH HỢP CÔNG TRÌNH CÓ SẴN VÀO ADD-ON (`.mcstructure`, KHÔNG TỰ XÂY BẰNG CODE)

**Quy tắc bắt buộc:** Tuyệt đối **KHÔNG** viết vòng lặp JS đặt từng block để xây công trình. Dùng **Minecraft Bedrock Structure System**:
1. Tải map công trình miễn phí có sẵn từ MCPEDL / PlanetMinecraft (chuyển Java $\to$ Bedrock bằng **Chunker** hoặc **Amulet Editor**; ghi nguồn nếu phát hành công khai).
2. Xuất `.mcstructure` bằng `/give @s structure_block` (tối đa `64x384x64`/file) vào `Naruto_BP/structures/naruto/`:
   - `ichiraku_ramen.mcstructure`, `konoha_gate.mcstructure`, `training_ground.mcstructure`, `mission_office.mcstructure`
   - `akatsuki_hideout.mcstructure` (hang đá/căn cứ Boss Akatsuki)
   - `bijuu_shrine.mcstructure` (**Đền Phong Ấn Vĩ Thú** — nơi triệu hồi thử thách, tìm `dna_sample` cổ, hoặc dâng 10 Nhẫn!)
   - `volcano_caldera.mcstructure` (**Miệng Núi Lửa** — nơi hay kích hoạt sự kiện phun trào!)
3. **Marker tự động spawn NPC:** Đặt marker đặc biệt lúc save $\to$ khi `world.structureManager.place(...)` hoàn tất (dùng **`TickingAreaManager`** của bản `2.6.0` nạp tạm vùng chunk rồi **gỡ ngay sau khi đặt xong!**), Script tự quét Marker, thay bằng không khí và spawn NPC/Boss đúng `1` lần.
4. **Sinh tự nhiên (`features/` + `feature_rules/`):** JSON chuẩn phân bố theo Biome, kiểm tra độ dốc/không spawn lơ lửng trên biển (kết hợp `world.containsBiomes(...)` khi dò hướng qua la bàn).

---

### 12. NPC ĐỒNG MINH, QUÁI VẬT, TRIỆU HỒI & MODEL 3D

- **6 NPC Đồng minh bất tử (dùng `minecraft:pushable_by_block` bỏ `minecraft:pushable_by_entity` để không bị xô lệch khỏi quán/tháp!):** `ramen_vendor` (Ramen/Dango), `mission_giver` (Nhiệm vụ D$\to$S & Rank), `sensei_npc` (Cuộn chiêu, Kỳ thi, cấp lại `ninja_scroll`), `blacksmith_npc` (Nhẫn cụ, sửa đồ, rèn khoáng vật thiên tai), `medic_npc` (Hồi máu/Chakra, giảm `ms_strain`), `black_market_npc` (Chợ đen ban đêm — bán `clan_reroll_scroll`, `ring_ku`, `bijuu_seal_scroll`, `susanoo_essence`, `edo_scroll`, cuộn hiếm).
- **Quái thường (JSON `1.26.10` nghiêm ngặt):** `bandit` (`24` HP), `rogue_ninja` (`45` HP), `mist_assassin` (`60` HP — mạnh trong Sương Mù!), `sound_ninja` (`50` HP), `white_zetsu` (`55` HP — **vật chứa lý tưởng cho Edo Tensei!**).
- **Triệu hồi & Avatar:** `shadow_clone_entity`, `summon_toad`, `summon_snake`, `summon_dog`, **`naruto:susanoo_avatar`** (scale `6`–`8` block), **`naruto:edo_ninja`** (tái tạo mảnh giấy xám).
- **Model 3D (Blockbench) & Texture:** Icon `16x16`/`32x32` đồng bộ pixel art Vanilla; Giáp/Băng trán `64x64`; Attachables 3D (`akatsuki_cloak`, `akatsuki_hat`, `obito_mask`, `hokage_cloak`, `samehada`, `hidan_scythe`, `gunbai`, `headband`, khung xương Susanoo màu). Cung cấp **ít nhất 4 file `.geo.json` mẫu hoàn chỉnh** (có mẫu Susanoo khung xương/bán thân gọn nhẹ!), hướng dẫn placeholder PNG đúng màu, **`sound_definitions.json` có fallback Vanilla**, và **KHÔNG** dùng shader `ESSL_300`.

---

### 13. LỘ TRÌNH XÂY DỰNG 12 GIAI ĐOẠN (TUYỆT ĐỐI KHÔNG GỘP)

Thực hiện **tuần tự từng giai đoạn một**. Sau mỗi giai đoạn phải:
1. Liệt kê toàn bộ đường dẫn file đã tạo/cập nhật.
2. Nêu rõ cách test nhanh trong game **Minecraft Bedrock 26.10** (PC & Mobile).
3. **DỪNG LẠI** chờ tôi xác nhận rồi mới làm giai đoạn kế tiếp.

- **Giai đoạn 1:** Sơ đồ cây thư mục chuẩn BP + RP (có thêm `fogs/`, `scripts/akatsuki/`, `scripts/bijuu/`, `scripts/edo/`, `scripts/susanoo/`, `scripts/environment/`), `manifest.json` chuẩn **26.10** (`format_version: 2`, **`min_engine_version: [1, 26, 10]`**, **`@minecraft/server: "2.6.0"`**, **`@minecraft/server-ui: "2.0.0"`**, UUIDv4 riêng), `languages.json`, `vi_VN.lang`, `en_US.lang` nền tảng.
- **Giai đoạn 2:** Core Script (`config/`, `utils/`, `storage.js`, `stats.js`, `chakra.js`, `rank.js`, `currency.js`, `hud.js`, `settings_ui.js`, `main.js`) + `worldLoad` khởi tạo, Menu tạo nhân vật, **Menu Cài Đặt / Admin Panel** (gồm tùy chọn `mobileAimAssist` dùng `getAimAssist()` & lệnh `/scriptevent`), `naruto:ninja_scroll`, `naruto:jutsu_caster` & `naruto:chakra_focus` (đặt `unbreakable`).
- **Giai đoạn 3:** Hệ thống **12 Gia tộc** (`clans/` — toàn bộ passive, downside, tương tác Sói dùng filter `is_tamed`, Đói, Bóng tối, gacha/chọn tộc theo `gacha_clan_only`, UI Hồ sơ & Cộng SP).
- **Giai đoạn 4:** Quặng Chakra (kèm world gen ore feature!), Nguyên liệu thường/thiên tai/Boss, **`susanoo_essence`, `edo_scroll`, `dna_extractor`, `dna_sample`**, Thức ăn/Dược phẩm, **Toàn bộ Vũ khí, Thất Kiếm, Lưỡi Hái Hidan, Bộ 10 Nhẫn Akatsuki**, **Bộ Giáp Set Bonus (mặt nạ ANBU chống tro/bão cát)**, Recipes (`format_version: "1.26.10"`), Scripts xử lý hiệu ứng đặc biệt (`entityItemPickup` / `entityItemDrop`).
- **Giai đoạn 5:** Engine Jutsu Data-driven + Hoàn trả block tạm (dùng `Block.hasComponent`) + **5 Nguyên tố ($M_{\text{env}}$ Minecraft & Thiên tai)** + Nhẫn thuật cơ bản (Hỏa, Thủy, Phong, Lôi, Thổ 20 chiêu) + Rasengan, Phân thân, Thuấn thân, Thế thân (`oak_log` qua `world.beforeEvents.entityHurt`), Phi Lôi Thần + Particle JSON (block light shading 26.10).
- **Giai đoạn 6:** Huyết kế giới hạn (Sharingan 1$\to$5, Byakugan xuyên sương/quét quặng, Rinnegan, Mộc/Băng/Dung), **Susanoo 4 cấp độ & 4 biến thể (Shisui/Itachi/Sasuke/Madara)**, **Edo Tensei (`edo_ninja`, `edo_regen` qua `entityHeal`/`entityHurt` beforeEvents, phản chủ & 3 cách giải trừ)**, **Sage Mode (Cóc/Rắn)**, **Bát Môn (1$\to$8)**, Ảo thuật, Y thuật (Bách Hào), và **chiêu độc quyền của 12 Tộc**.
- **Giai đoạn 7:** 6 NPC Đồng minh (UI Shop Ryo, Nhiệm vụ D$\to$S, Kỳ thi chặn dmg ở `10%` HP qua `entityHurt`, Thợ rèn, Y nhẫn, Chợ đen), Quái thường (có `white_zetsu`), Triệu hồi (`Kuchiyose`), **Giám khảo `exam_proctor`** & Spawn Rules (tất cả Entity JSON `1.26.10` dùng `pushable_by_block`/`pushable_by_entity`, cấm `pushable`!).
- **Giai đoạn 8:** **Đầy đủ 10 Boss Akatsuki** (Pain, Konan, Itachi, Kisame, Deidara, Sasori, Hidan, Kakuzu, Zetsu, Obito) — mỗi người 3 Phase + cơ chế đặc trưng (Kamui/Vòng Hidan qua `entityHurt`, 5 tim Kakuzu, Susanoo Itachi, Thủy lao, C0...), **Bộ sưu tập 10 Nhẫn Akatsuki**, kết nối **drop `dna_sample` cho Edo Tensei** & `akatsuki_summon_scroll`.
- **Giai đoạn 9:** **Đầy đủ 9 Vĩ Thú (1$\to$9 Đuôi)** (`scripts/bijuu/`) — Wild Bijuu Bosses (`1.26.10`), `bijuu_seal_scroll`, `bijuu_release_scroll`, 3 cấp độ biến hình Jinchuriki, thanh Cuồng nộ / Thuần phục (`bijuu_bond`), Bijuudama, tùy chọn `UNIQUE_BIJUU` PvP.
- **Giai đoạn 10:** **Môi trường Sinh động & 8 Thiên Tai Tự Nhiên** (`RP/fogs/`, `scripts/environment/`, phát hiện mái che `isSheltered`, entity `tornado_core` không `pushable`, mưa đá lửa hoàn trả magma tạm, Bão tuyết/cát/sương mù/huyết nguyệt/địa chấn, ambient hoa anh đào/đom đóm Chakra, lệnh `/scriptevent naruto:disaster` & `weather_charm`).
- **Giai đoạn 11:** Tích hợp **Công trình có sẵn (`.mcstructure`)** (Quán Ramen, Cổng Làng Lá, Sân Tập, Tháp Nhiệm Vụ, Hang Ổ Akatsuki, Đền Vĩ Thú, Miệng Núi Lửa), Marker tự spawn NPC/Boss, `features/`, `feature_rules/`, **`world.containsBiomes(...)`**, và `structureManager.place()` có **`TickingAreaManager`** dọn dẹp sạch.
- **Giai đoạn 12:** Model 3D (`.geo.json` mẫu có Susanoo + attachables, không `ESSL_300`), `sound_definitions.json` (fallback Vanilla), Checklist test Mobile/PC/Multiplayer trên **Minecraft Bedrock 26.10** (cả độ mượt thiên tai, Susanoo/Edo & chống kẹt fog), debug Content Log, tối ưu hiệu năng và đóng gói `.mcaddon`.

---

Hãy bắt đầu ngay với **Giai đoạn 1: Khởi tạo, Cây thư mục & Manifest chuẩn Minecraft Bedrock 26.10 (`min_engine_version: [1, 26, 10]`, `@minecraft/server@2.6.0`, `@minecraft/server-ui@2.0.0`)**.

---

## CÁC PROMPT PHỤ (DÙNG KHI CẦN)

### 1. Sửa lỗi Content Log (Giữ đúng chuẩn Bedrock 26.10)
```text
Khi test Add-on ở Minecraft Bedrock 26.10 (1.26.10), Content Log báo lỗi:
[DÁN NGUYÊN VĂN LỖI VÀO ĐÂY]

Hãy giữ nguyên chuẩn Bedrock 26.10: `min_engine_version: [1, 26, 10]`, `@minecraft/server: "2.6.0"`, `@minecraft/server-ui: "2.0.0"`, `entity.isValid` (không có `()`), `system.beforeEvents.startup`, `world.afterEvents.worldLoad`, dùng `minecraft:pushable_by_block` / `pushable_by_entity` (KHÔNG dùng `minecraft:pushable`), và không dùng shader `ESSL_300`. Chỉ rõ nguyên nhân và gửi lại TOÀN BỘ file bị lỗi đã sửa hoàn chỉnh (tuyệt đối không viết tắt).
```

### 2. Chuyển sang đoạn chat mới khi hội thoại quá dài
```text
Hãy xuất ra bản "Báo cáo Trạng thái Dự án (Bedrock 26.10)" gồm:
1. Danh sách toàn bộ file đã tạo (BP & RP).
2. UUID, `min_engine_version` (`[1, 26, 10]`) và phiên bản `@minecraft/server` (`2.6.0`), `@minecraft/server-ui` (`2.0.0`) trong `manifest.json`.
3. Toàn bộ Dynamic Property keys, Identifier, Clan IDs, Jutsu IDs, Susanoo/Edo IDs, Akatsuki/Bijuu IDs và Disaster IDs đã triển khai.
4. Giai đoạn tiếp theo cần làm và những lưu ý schema 26.10 tránh đụng code cũ.
Để tôi dán sang đoạn chat mới tiếp tục làm mượt mà.
```

### 3. Tinh chỉnh Tần suất Thiên tai / Susanoo / Edo / Boss / PvP
```text
Dựa trên kiến trúc Data-driven hiện tại của dự án (Minecraft Bedrock 26.10), hãy cân bằng lại thông số của [tên Thiên tai / Susanoo / Edo Tensei / Boss Akatsuki / Vĩ Thú / Tộc] theo hướng [dễ hơn cho Survival solo / khó hơn cho server PvP / tối ưu nhẹ hơn cho máy Android yếu].
Yêu cầu: Giữ nguyên Dynamic Properties, chuẩn schema 26.10, quy tắc không phá block mặc định và xuất đầy đủ toàn bộ file đã chỉnh sửa.
```