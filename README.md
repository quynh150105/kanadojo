# LearnJapanese

Ứng dụng Expo React Native luyện Hiragana và Katakana, mỗi bảng 104 chữ (46 cơ bản, 25 âm đục và bán đục, 33 âm ghép), chạy trên Android và web.
Giữ nội dung Hiragana/Katakana/Romaji, giao diện tối và các chức năng flashcard.

## Chức năng

- Hai tab **Hiragana / Katakana** cùng giao diện và chức năng; tiến độ của mỗi bảng chữ được lưu riêng.
- Mười chế độ: 46 chữ cơ bản xáo trộn; âm đục và bán đục; âm ghép; toàn bộ 104 chữ; A → N; N → A; A → T (20 chữ); N → Y (18 chữ); R → N (8 chữ); ôn chữ sai.
- Chạm để lật thẻ; vuốt **trái để quay lại**, vuốt **phải để sang từ tiếp theo**.
- **Trắc nghiệm** 10 câu: nhìn chữ chọn romaji hoặc nghe chọn chữ. Chữ trả lời sai được thêm vào chế độ ôn chữ sai.
- Nút **Nghe** dùng giọng tiếng Nhật của thiết bị (`expo-speech`). Nếu thiết bị chưa có giọng này, nút bị tắt trên web.
- Có nút **Trước / Tiếp**. Di chuyển không thay đổi đánh dấu.
- Mỗi từ có một trạng thái mới nhất: **Đã nhớ / Chưa nhớ**. Đánh dấu lại cập nhật trạng thái, không cộng trùng.
- Xáo trộn, bắt đầu lại hoặc đổi chế độ giữ các đánh dấu. Bộ đếm tính trên bộ từ đang chọn.
- Trên web: `Space` lật thẻ, `←` chưa nhớ, `→` đã nhớ, `↓` từ tiếp theo.

## Lưu tiến độ

AsyncStorage lưu đánh dấu, chế độ, thứ tự bộ từ và vị trí học. Đóng rồi mở lại app sẽ
khôi phục tiến độ đã lưu, kể cả trạng thái hoàn thành lượt học.

- **Android:** dữ liệu nằm trong bộ nhớ app trên thiết bị.
- **Web:** dữ liệu nằm trong bộ nhớ trình duyệt của website.
- Không đồng bộ giữa thiết bị hoặc giữa Android và web. Gỡ app, xóa dữ liệu app hoặc xóa dữ liệu website sẽ mất tiến độ cục bộ.

Nếu báo không lưu được, giữ app mở và chọn **Thử lưu lại**. Nếu không đọc được tiến độ,
app hiển thị **Thử lại** và không tự ghi đè dữ liệu đang có. Nút **Đặt lại tiến độ** cất dữ liệu cũ sang khóa `:backup:` rồi bắt đầu lại.

## Chạy dự án

Khuyến nghị Node.js **22 LTS, từ 22.13 trở lên**, và npm. Các nhánh Node khác được hỗ trợ ghi trong `package.json`.

```sh
npm ci
npm start
```

Trên Android, mở **Expo Go** và quét mã QR. Điện thoại và máy chạy Metro cần cùng mạng Wi-Fi.
Hoặc mở thiết bị/emulator Android đã kết nối với máy rồi chạy:

```sh
npm run android
```

Để build và cài bản release lên điện thoại đã kết nối:

```sh
npx expo run:android --variant release --device
```

APK nằm trong `android/app/build/outputs/apk/release/`. Bản release nhúng sẵn mã JavaScript nên không cần Metro hoặc Expo Go để chạy.

Trên Windows với Ninja cũ đi kèm Android SDK CMake 3.22.1, plugin `plugins/withAndroidCmakePaths.cjs`
đặt `expo.android.cmakeObjectPathMax=240` để CMake rút gọn đường dẫn object C++, tránh lỗi Ninja `mkdir` do vượt giới hạn đường dẫn.
Nếu đã có thư mục `android` trước khi cập nhật cấu hình này, đồng bộ lại trước khi build:

```sh
npx expo prebuild --platform android --no-install
```

Chạy web:

```sh
npm run web
```

## Kiểm tra và xuất bản

```sh
npm test
npm run build:web
npm run export:android
```

- `build:web` xuất website vào `dist/`.
- `export:android` xuất JavaScript và tài nguyên Android vào `dist-android/`; đây **không phải APK**.
- Các kiểm tra tự động kiểm tra logic học và lưu/khôi phục dữ liệu; không thay thế kiểm tra trên điện thoại.

Tại lần cài này, `npm audit` báo 3 cảnh báo moderate từ chuỗi thư viện công cụ Expo → fingerprint → minimatch.
Chưa ép đổi major của minimatch hoặc hạ SDK Expo theo gợi ý `audit fix --force`.

GitHub Pages dùng workflow `.github/workflows/deploy-web.yml` để kiểm tra, build và deploy
`dist/` khi push lên `main`. Trong repo, chọn **Settings → Pages → Source → GitHub Actions**.
Workflow lấy `base_path` từ `actions/configure-pages` và truyền qua `EXPO_BASE_URL` để
build đúng đường dẫn con của website. Khi tự build cho đường dẫn con, đặt biến này theo
đường dẫn deploy, ví dụ `/LearnJapanese`.

## Cấu trúc

```text
App.js                          Giao diện và tương tác Android/web
index.js                        Điểm vào Expo
src/study.js                    Hai bảng chữ, chế độ và logic học
src/quizLogic.js, QuizView.js   Trắc nghiệm
src/speech.js                   Phát âm tiếng Nhật
src/Button.js                   Nút bấm dùng chung
src/progressStorage.js          Lưu và khôi phục tiến độ
src/styles.js                   Kiểu dáng React Native
tests/                          Kiểm tra logic và bộ nhớ
app.config.js                   Cấu hình Android/web
package.json                    Lệnh chạy và thư viện
.github/workflows/deploy-web.yml Build và deploy GitHub Pages
```
