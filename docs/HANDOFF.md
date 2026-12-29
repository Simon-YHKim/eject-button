# HANDOFF — 비상탈출 (Eject Button)

> **Android 앱 "비상탈출".** 곤란한 자리에서 빠져나올 수 있게 **가짜 전화**를 걸어주는 앱.
> Play 프로덕션 운영 중 (패키지 `com.simonykim.ejectbutton`, 177개국).
>
> **읽는 법** — 맨 위 `## Latest` 하나만 읽으면 복귀된다. 그 아래 `## 알아둘 것` 은
> 반복해서 다시 알아내게 되는 사실 모음이고, `## 세션 로그` 는 누적 이력이다.
> 세션을 끝낼 때 새 `## Latest` 를 맨 위에 덧붙이고 **직전 블록의 `Latest — ` 접두사를 뗀다**
> (`## Latest` 마커는 항상 정확히 하나).
>
> **역할 구분** — 이 파일은 **기록**(커밋되는 역사)이다.
> `E:/2ndB/_sync/`(gitignore, 로컬 전용)는 **전달**(읽으면 비우는 우편함)이고,
> 세션 간 즉시 메시지는 `_sync/TO-CLI.md` · `_sync/TO-GUI.md` 를 쓴다.

---

## Latest — 26.12.29 16:17 / 벨소리 고르기, 빌드 2.0.0 (34) 는 Simon 의 업로드 승인 대기

### 빌드 2.0.0 (27) 을 진짜 iPhone 에서 본 결과 (Simon, iOS 26.3.1)
| 본 것 | 결과 |
|---|---|
| 고른 사진이 전화 화면 뒤에 깔리는지 | 깔린다 |
| "10초"로 기다리는 동안 검은 화면 | 된다 |
| 벨소리 | 난다. 폰 벨소리를 쓰거나 고를 수 있으면 좋겠다고 했다 → 이번에 했다 |
| 전화 화면의 말과 색 | 진짜와 다른 곳이 있었다 → 이번에 고쳤다 |

### 바뀐 것
- **벨소리 고르기** ([PR #52](https://github.com/Simon-YHKim/eject-button/pull/52)). 설정 → 벨소리에서 하나씩 들어 보고 고른다. 앱 벨소리는 열두 개이고 여덟 개가 새것이다. "없음"이 벨소리 스위치를 대신한다.
  - Android: 폰의 벨소리 목록과 내 파일. 기본은 폰 벨소리다.
  - iPhone: 음악 앱의 곡과 내 파일. 앱이 앞 1분을 복사해 둔다. 폰의 기본 벨소리와 Apple Music 구독 곡은 쓸 수 없다(이유는 `DECISIONS.md` 26.12.28 02:26, 26.12.29 10:47). 잠긴 폰과 다른 앱 위에서는 폰 벨소리가 울린다.
- 아이폰 전화 화면: 이름 위에 번호 대신 "휴대전화", 버튼 말은 iOS 26 의 번역(수락 → 응답), 더 선명한 빨강과 초록.
- **Android: 설정 앱이나 파일 고르기가 떠 있을 때 온 전화가 보인다** ([PR #53](https://github.com/Simon-YHKim/eject-button/pull/53), 빌드 34 보다 나중에 합쳤고 iPhone 과는 상관없다). 전에는 벨만 울리고 화면이 안 보여서 받을 수도 끊을 수도 없었다. 시스템의 그 화면들은 다른 앱의 창을 숨긴다. Android 8~10 은 공개된 방법이 없어서 그대로다.

### 확인한 것
- iPhone 17 과 iPad 시뮬레이터: 벨소리 창, 앱 벨소리 고르기, 영어와 한국어의 전화 화면. iPhone 17 에서는 파일을 골라 60초로 잘린 복사본이 생기고, 그 뒤에 전화가 뜨는 것까지 봤다.
- Android 16 에뮬레이터: 미리 듣기, 앱 벨소리로 전화, 내 파일, 깨진 파일의 안내, 폰 벨소리 목록. 설정 앱, 파일 고르기, 홈, PIN 잠금 위로 온 전화는 화면을 녹화해서 봤다. 설정 앱과 파일 고르기에서는 시작할 때 0.1초, 끝날 때 0.5초쯤 까만 화면이 지나간다.

### 확인하지 못한 것
- 음악 앱에서 고르기. 시뮬레이터에 음악 앱이 없어서 진짜 iPhone 이 처음이다. 새 벨소리를 귀로 들어 보지도 못했다.
- 진짜 갤럭시의 벨소리 목록.
- 코드만 읽고 찾은 것(드물어서 고치지 않았다): Android 분할 화면에서는 다른 쪽 앱이 전화를 계속 가릴 수 있다. 지문을 등록하려고 PIN 을 묻는 창에 전화가 오면 그 창이 닫힌다.

### 검사에서 누르기가 사라지던 일
- 시뮬레이터 시험이 오늘 세 번 떨어졌다. 누르기 한 번이 아무 일도 하지 않아서다. 26.12.27 17:22 블록에 적은 "먼저 둘러보기"와 같은 증상이다. 사라진 것은 모두 시험 도구가 막 시작했거나 화면을 돌린 뒤의 첫 누르기였다.
- 디버거를 붙인 한 번에서는 손을 떼기 전에 iOS 가 누르기를 취소했다. [Maestro 이슈 #3686](https://github.com/mobile-dev-inc/Maestro/issues/3686) 이 같은 증상을 적고, 시뮬레이터가 시험 도구의 가상 터치스크린을 늦게 알아차리는 것을 원인으로 본다.
- **원인을 우리가 증명한 것은 아니다.** 우리 앱과 버튼만 있는 순정 앱을 번갈아 눌러 봤지만(앱을 켠 뒤 첫 누르기 각각 39번, 화면을 돌린 뒤 각각 7번) 둘 다 사라지지 않았다. 늦게 알아차린 기록은 두 번 나왔고, 그때는 누르기가 통했다. 진짜 손가락은 이 가상 터치스크린을 지나지 않는다.
- 그래서 시뮬레이터의 푸시와 위젯 서비스를 끄고, 앱을 켠 뒤 첫 누르기에는 두 번째 기회를 줬다. 그 뒤 두 번의 실행(PR #52, #53)은 두 번째 기회 없이 통과했고, 기기마다 10분쯤 걸리던 것이 4~6분으로 줄었다. 또 떨어지면 `ios-screens` 의 `simulator.log` 에서 `backboardd` 의 `cancel` 줄을 본다.

### 다음 1개
**Simon:** [실행 52462518771](https://github.com/Simon-YHKim/eject-button/actions/runs/52462518771) 의 업로드를 승인하고 TestFlight 에서 2.0.0 (34) 로 업데이트한다. 3일이 지나면 다시 만들어야 한다. 설정 → 벨소리에서 하나씩 들어 보고, 음악 앱과 파일에서 하나씩 고른 뒤, 앱을 연 채로 전화를 받아 본다.

### Simon 이 정할 것 (새로 생긴 것)
- 새 벨소리 여덟 개 중 마음에 들지 않는 것. 말하면 뺀다.
- 남은 시험 브랜치: `trial/android-call`, `trial/ring-file`, `trial/first-tap`. "지워" 하면 지운다. 전부터 남은 것은 26.12.27 17:22 블록에 있다.

나머지 정할 것과 막힌 것은 26.12.27 17:22 블록과 같다.

---

## 26.12.28 01:38 / 빌드 2.0.0 (27) 을 TestFlight 에 올림

- **빌드 2.0.0 (27) 을 올렸다**([실행 52117799432](https://github.com/Simon-YHKim/eject-button/actions/runs/52117799432), Simon 승인, 업로드 4분). 아이폰 배치의 전화 화면과 배경 사진 고르기, Google 테스트 광고가 들어 있다. 바뀐 것과 확인한 것은 아래 26.12.27 23:17, 20:48 블록에 있다.
- 진짜 iPhone 에서는 아직 확인하지 않았다.

### 다음 1개
**Simon:** TestFlight 에서 2.0.0 (27) 로 업데이트한다. 설정 → 전화 화면 → 사진 고르기에서 폰 배경화면과 같은 사진을 고르고, "10초"를 골라 전화를 받아 본다. 기다리는 동안 화면이 검게 변하는지, 벨소리가 나는지도 본다(무음 모드에서는 진동만 나는 것이 맞다).

정할 것과 막힌 것은 26.12.27 17:22 블록과 같다.

---

## 26.12.27 23:17 / 빌드 2.0.0 (27) 을 만듦, Simon 의 업로드 승인 대기

바뀐 것은 바로 아래 26.12.27 20:48 블록에 있다. PR #49 는 Simon 이 허락해서 합쳤다.

- 그 블록을 쓴 뒤에 더한 것: 전화가 울리는 동안에도 시계와 배터리가 보인다. 진짜 iPhone 이 그렇고, iPad 에서 받는 순간 이름이 밀리던 것도 없어졌다.
- **시뮬레이터에서 확인했다**(iPhone 17, iPad, [실행 52110881413](https://github.com/Simon-YHKim/eject-button/actions/runs/52110881413)): 사진을 고르면 설정 미리보기와 전화 화면(울릴 때, 통화 중) 뒤에 깔린다. 화면을 직접 봤다.
- Android 는 그대로다. 에뮬레이터에서 갤럭시와 픽셀 스타일의 미리보기, 홈, 실제 전화 화면을 봤다.
- **빌드 2.0.0 (27)**([실행 52117799432](https://github.com/Simon-YHKim/eject-button/actions/runs/52117799432), `ads=test`)의 업로드가 승인을 기다린다. 3일이 지나면 압축 파일이 지워져서 다시 만들어야 한다.

### 다음 1개
**Simon:** [실행 52117799432](https://github.com/Simon-YHKim/eject-button/actions/runs/52117799432) 의 업로드를 승인하고, TestFlight 에서 2.0.0 (27) 로 업데이트한다. 설정 → 전화 화면 → 사진 고르기에서 폰 배경화면과 같은 사진을 고르고, "10초"를 골라 전화를 받아 본다. 기다리는 동안 화면이 검게 변하는지, 벨소리가 나는지도 본다.

정할 것과 막힌 것은 26.12.27 17:22 블록과 같다.

---

## 26.12.27 20:48 / 아이폰 전화 화면을 아이폰 배치로, 배경 사진 고르기

### 빌드 2.0.0 (20) 을 진짜 iPhone 에서 본 결과 (Simon, iOS 26.3.1)
| 본 것 | 결과 |
|---|---|
| 앱을 열어 두고 받은 전화의 앱 이름 | 안 보인다. 해결 |
| 진동 | 난다 |
| 통화 화면의 시계, 음소거, 스피커, 끊기 | 나온다 |
| 광고 | 홈의 배너와, 받은 통화를 끊은 뒤의 전면 광고(테스트)가 뜬다. 거절하면 안 뜨는 것은 의도한 동작이다 |
| 전화 화면의 모습 | 검은 바탕에 버튼이 적어서 진짜 아이폰과 다르다 → 이번에 고쳤다 |
| 기다리는 동안 검은 화면 | 못 봤다. 사진에는 "지금"이 골라져 있었다. "10초"로 다시 봐야 한다 |
| 벨소리 | 아직 듣지 못했다(진동만 답함) |

### 바뀐 것 ([PR #49](https://github.com/Simon-YHKim/eject-button/pull/49))
- 앱이 직접 띄우는 아이폰 전화 화면이 iOS 26.3.1 전화 화면의 배치를 따른다. 실제 전화와 설정 미리보기가 `mobile/src/call/CallFace.tsx` 하나를 같이 쓴다. 영상통화, 더 보기, 키패드는 그림일 뿐이다.
- 설정 → 전화 화면 → **사진 고르기**가 아이폰에도 생겼다. 앱은 폰 배경화면을 읽을 수 없어서 같은 사진을 한 번 고른다. 권한은 묻지 않는다. 사진은 흰 글자가 읽힐 만큼 어둡게 복사한다(`CallPhoto.swift`).
- PR #48(TestFlight 업로드 제한 시간 20분)은 #49 에 들어 있어서 닫았다.
- CI 가 앱의 시작 장면(`start.mp4`)을 더는 녹화하지 않는다. 녹화 도구가 40분 동안 멈췄다. 시뮬레이터 단계에는 45분 제한을 걸었다.
- 네이티브 미리보기 `CallScreen.swift`, `CallPreviewView.swift` 를 지웠다.
- **심사 위험이 커졌다**: 애플 화면과 비슷할수록 지침 5.2.5 로 거절당할 수 있다. 거절되면 `CallFace.tsx` 만 바꾸면 된다.

### 확인한 것과 못 한 것
- 단위 테스트 213개, Android 에뮬레이터에서 흉내 낸 아이폰 전화(기본 배경, 밝은 사진, 가로, 작은 화면에 큰 글자). 다른 회사 모델의 코드 검토에서 나온 5건을 고쳤다.
- 시뮬레이터 시험(iPhone 17, iPad)이 이제 사진을 고르고 그 사진 위로 전화를 받는다. 결과는 PR #49 의 `ios` 검사와 `ios-screens` 에 있다.
- 진짜 iPhone 에서 사진 고르기는 아직 아무도 못 봤다(`mobile/modules/eject-call/ios/README.md` 19번).

### 다음 1개
**Simon:** PR #49 를 합쳐도 되는지 정한다(파일 두 개를 지운다). 합친 뒤 `testflight.yml` 을 `ads=test` 로 돌리고 업로드를 승인하면, 새 빌드에서 사진을 골라 전화를 받아 본다. "10초" 대기의 검은 화면과 벨소리도 같이 본다.

정할 것과 막힌 것은 26.12.27 17:22 블록과 같다.

---

## 26.12.27 18:49 / 빌드 2.0.0 (20) 을 TestFlight 에 올림

바뀐 것과 확인한 것은 바로 아래 26.12.27 17:22 블록에 있다.

- **빌드 2.0.0 (20) 을 올렸다**([실행 52080819914](https://github.com/Simon-YHKim/eject-button/actions/runs/52080819914), Simon 승인). 앱을 연 채로 받으면 이름이 안 나오는 전화 화면, 지금 앱의 디자인, Google 테스트 광고가 들어 있다.
- 첫 업로드는 GitHub 이 빌려준 맥의 연결이 끊겨 46분 만에 실패했다. 실패한 작업만 다시 걸고 다시 승인받아 4분 만에 끝났다. 업로드 제한 시간을 60분에서 20분으로 줄였다.

### 다음 1개
**Simon:** TestFlight 에서 2.0.0 (20) 으로 업데이트하고, "10초"를 고른 뒤 잠그지 말고 둔다. 화면이 저절로 검게 변하는지, 전화 화면에 앱 이름이 없는지, 벨과 진동이 나는지, 끊은 뒤 광고가 나오는지, 디자인이 지금 앱과 비슷한지 본다.

정할 것과 막힌 것은 아래 블록과 같다.

---

## 26.12.27 17:22 / 아이폰: 앱을 열어 두면 앱 이름 없이 전화가 온다. 디자인은 지금 앱의 모습으로

### 바뀐 것
| 빌드 13 에서 Simon 이 짚은 것 | 한 일 |
|---|---|
| 전화 화면에 "비상탈출"이 보인다 | 앱을 열어 둔 동안에는 CallKit 대신 **앱이 직접** 전화 화면을 띄우고 벨을 울린다. 이름이 안 나온다 |
| (함께 바꿈) 앱을 열어 두고 기다리면 홈 화면이 그대로 보인다 | 기다리는 동안 5초간 만지지 않으면 화면이 저절로 검게 바뀐다. 만지면 돌아온다 |
| 통화가 끝나면 잠금 화면이라 광고를 볼 수 없다 | 앱에서 받은 전화는 앱에서 끝나고, 그 뒤에 광고가 이어진다 |
| 광고가 아예 안 뜬다 | AdMob 에 iOS 앱과 광고 단위를 만들었다. 시험 빌드는 우리 앱 ID 에 Google 테스트 광고를 쓴다. 시뮬레이터에서 배너를 확인했다 |
| 지금 갤럭시에 깔린 앱과 다르다 | 둥근 사각 버튼, 로고와 빨간 이름, 빨간 선택, 엄마·아빠 얼굴, 두 질문을 되살렸다. 줄인 구조는 그대로다 |
| (시험하다 찾음) 시간을 직접 넣으면 예전 숫자 뒤에 붙는다. 25를 넣으면 6025초가 된다 | 칸을 비워 두고 예전 숫자는 흐린 안내로만 보여 준다 |

- **바꿀 수 없는 것**: 폰이 잠겨 있거나 다른 앱을 쓰는 중이면 iOS 의 전화 화면이 뜨고, 거기에는 앱 이름이 보인다. 이름을 숨기는 공개 방법은 없다(CallKit, LiveCommunicationKit, AlarmKit 을 따로 조사했고 결론이 같다). 설정의 전화 화면에도 그렇게 적었다.
- 머지: [PR #44](https://github.com/Simon-YHKim/eject-button/pull/44), [PR #46](https://github.com/Simon-YHKim/eject-button/pull/46). 디자인 PR #45 의 커밋은 #46 에 들어 있다.
- TestFlight 를 시작할 때 `ads` 는 `test` 그대로 둔다. `real` 은 앱스토어에 낼 빌드에만 고른다(`mobile/RELEASE.md` 6절).

### 확인한 것과 못 한 것
- 시뮬레이터(iPhone 17, iPad): 벨 화면 → 받기 → 통화 → 끊기 → 전면 광고, 거절, 검은 대기 화면에서 저절로 오는 전화, 배너. 광고는 모두 Google 테스트 광고다.
- **진짜 iPhone 에서는 아직 아무도 못 봤다**: 벨소리와 진동, 무음 스위치, 옆 버튼, 귀에 댈 때, 통화 뒤 전면 광고. 목록은 `mobile/modules/eject-call/ios/README.md` 14~18번.
- 시뮬레이터에서 첫 화면의 "먼저 둘러보기"를 눌렀는데 한 번 반응이 없었다. 누름은 앱 창까지 도착했다. 10번 더 해 봤고, 누름이 앱에 닿은 9번은 모두 넘어갔다(한 번은 시험 도구가 멈춰서 닿지 않았다). 원인은 모른다. 진짜 iPhone 에서 첫 누름이 안 먹으면 이것부터 본다.
- CI 의 시뮬레이터는 느리다. 한 번 누르는 데 20초가 걸리기도 해서, 시간에 쫓기는 단계는 `ios.yaml` 에 넣지 않는다.

### 다음 1개
**Simon:** [실행 52080819914](https://github.com/Simon-YHKim/eject-button/actions/runs/52080819914) 의 업로드를 승인하고, TestFlight 에서 2.0.0 (20) 으로 업데이트해서 본다. 앱을 연 채로 ① "지금" ② "10초"로 두고 화면이 검게 바뀐 뒤 전화를 받아 본다. 앱 이름이 없는지, 벨과 진동이 나는지, 끊은 뒤 광고가 나오는지 확인한다.

### Simon 이 정할 것 (새로 생긴 것)
- AdMob 이 지금 스토어에 있는 Android 앱을 "검토 필요, 광고 게재가 제한됨"으로 표시한다. Play 스토어 등록정보를 연결하면 풀린다고 나온다. 안 하면 광고 수입이 제한된다.

나머지 정할 것과 막힌 것은 26.12.26 18:15 블록과 같다.

남은 브랜치: `claude/brand-look`(#45, 내용은 #46 으로 머지됨), `trial/app-store-shots`, `trial/ipad-black`, `trial/ios-earpiece`, `trial/ios-ads`. Simon 이 "지워" 하면 지운다.

---

## 26.12.27 11:11 / 빌드 13 iPhone 결과: 수화기와 화면 꺼짐은 해결, 이름은 그대로 보임

### 진짜 iPhone 결과 (Simon, iOS 26.3.1, 빌드 2.0.0 (13))
| 본 것 | 결과 |
|---|---|
| 잠금 화면에서 받은 직후의 스피커 | 꺼져 있다. 해결 |
| 귀에 대면 화면이 꺼지는지 | 꺼진다. 해결 |
| 마이크 허용 창, 앱이 꺼지는 것 | 없다 |
| 전화 화면의 "비상탈출" | **여전히 보인다** |
| 통화 뒤 광고 | 안 뜬다. 아래 설명 |

- 이름: `localizedName` 은 효과가 없어서 뺐다. 남은 방법은 아이콘 아래 이름을 바꾸는 것뿐이다.
- 광고: 우리 iOS 광고 ID 가 아직 없어서 빌드 13 까지는 아이폰에서 광고를 요청하지도 않았다. 다음 빌드부터 Google 테스트 광고가 나온다. 잠금 화면이나 다른 앱에서 받은 전화 뒤에는 원래 광고가 없다(`DECISIONS.md` 26.12.26 15:34). 보려면 앱을 연 채로 받고 끊는다.

### 다음 1개
**Simon:** 아이폰의 아이콘 아래 이름을 바꿀지 정한다. 스토어 이름은 "비상탈출" 그대로 둘 수 있다.

나머지 정할 것과 막힌 것은 26.12.26 18:15 블록과 같다.

---

## 26.12.27 03:15 / 빌드 2.0.0 (13) 을 TestFlight 에 올림

배경과 iPhone 테스트 결과는 바로 아래 26.12.26 18:15 블록에 있다.

- **빌드 2.0.0 (13) 을 올렸다**(실행 51984225120, Simon 승인). 빌드 9 에 넣으려던 iPhone 수정과 PR #40(한 시간이 넘는 시간 표시)이 들어 있다. 수정이 실제 iPhone 에서 듣는지는 아직 모른다.
- 빌드 9 는 올라가지 않았다. 승인한 업로드가 두 번 다 arm64 맥을 받지 못해 시작도 못 하고 취소됐다(실행 51917829609). 이 실행은 다시 걸지 않는다.
- 다시 걸 때마다 새 승인이 필요해서, 업로드 작업만 `macos-26-intel` 로 옮겼다([PR #42](https://github.com/Simon-YHKim/eject-button/pull/42)). 서명과 업로드가 Intel 맥에서 된다는 것을 확인했다(약 5분).
- 빌드 작업은 arm64 맥에 그대로 둔다. Intel 맥에서는 한 시간 안에 끝나지 않았다. arm64 맥을 못 받아 `cancelled` 로 끝나면 `gh run rerun <id> --failed` 로 다시 건다(승인 필요 없음).

### 다음 1개
**Simon:** TestFlight 에서 2.0.0 (13) 으로 업데이트하고 아래 블록의 "다음 1개"에 적힌 것을 본다.

정할 것과 막힌 것도 아래 블록과 같다.

---

## 26.12.26 18:15 / 진짜 iPhone 첫 테스트 결과와 수정, 옛 앱 문제 목록 대조

새 앱(Expo, Android + iOS)의 코드는 `mobile/`, 설명은 `mobile/README.md` · `mobile/DESIGN.md`, 출시 절차는 `mobile/RELEASE.md`, 결정은 `DECISIONS.md`.
Play 에 올라간 앱은 여전히 `app/` 에서 만든 1.7.5(1092)다. 새 앱은 스토어에 공개하지 않았고, iOS 만 TestFlight 내부 테스트에 있다.

### 진짜 iPhone 결과 (Simon, iOS 26.3.1, 빌드 2.0.0 (5))
| 본 것 | 결과 | 상태 |
|---|---|---|
| 지금 부르기, 받은 뒤의 이름과 시간 | 정상 | |
| 10초를 고르고 잠근 화면 | 정상. iOS 의 전화 화면이 뜬다 | |
| 연락처에서 고른 사람 | 정상 | |
| 잠금 화면에서 받자마자 스피커가 켜져 있음 | 문제 | 빌드 9 에 고친 코드가 들어간다. iPhone 확인 전 |
| 귀에 대도 화면이 안 꺼짐 | 문제 | 빌드 9 에 고친 코드가 들어간다. iPhone 확인 전 |
| 전화 화면에 "비상탈출 음성 통화" 가 보임 | 문제 | 빌드 9 에서 시도한다. 안 될 수 있다 |

앱 이름은 "비상탈출" 그대로 두고 전화 화면에서만 안 보이게 하는 것이 Simon 의 결정이다. Apple 에는 공식 방법이 없다. 그래서 iOS 14 부터 지원하지 않는다고 적힌 `localizedName` 에 "휴대전화"를 넣었다. 다음 빌드에서도 "비상탈출"이 보이면 이 값을 빼고, 이름을 바꿀지 다시 묻는다.

### 이번에 한 것
- [PR #39](https://github.com/Simon-YHKim/eject-button/pull/39) 머지: 옛 앱의 문제 161개를 새 코드와 하나씩 대조했다. 137개는 없어졌고 24개가 일부 또는 전부 남아 있어 중요한 것을 고쳤다. 그대로 두는 것과 이유는 `DECISIONS.md` 26.12.26 15:34 에 있다. 위 표의 iPhone 수정과, Android 에서 통화 중 음량 키가 미디어 음량을 바꾸던 것의 수정도 여기에 있다. 음량 키는 Android 16 에뮬레이터에서 확인했다. 갤럭시에서는 확인하지 않았다.
- [PR #40](https://github.com/Simon-YHKim/eject-button/pull/40) 머지: 한 시간이 넘는 통화와 대기는 `1:02:05` 로 나오고, 가장 큰 글자에서 긴 대기 시간이 잘리지 않는다. **빌드 9 에는 없다.** 다음 빌드에 들어간다.
- 남겨둔 작은 문제: 늦게 결제된 프리미엄은 통계(`premium_purchased`)에 잡히지 않는다. 알림 권한과 전화 권한은 도움말 화면에서만 켤 수 있다.
- 마이크 허용을 묻지 않는지는 시뮬레이터로 알 수 없었다. 비교하려고 녹음까지 시켰는데도 묻지 않았다(브랜치 `trial/ios-earpiece`, 실행 51910283031).

### 다음 1개
**Simon:** [실행 51917829609](https://github.com/Simon-YHKim/eject-button/actions/runs/51917829609)의 업로드를 승인하고, TestFlight 에서 2.0.0 (9) 로 업데이트한다. 새 빌드에서 볼 것: 받자마자 스피커가 꺼져 있는지, 귀에 대면 화면이 꺼지는지, 전화 화면에 앱 이름이 보이는지, 마이크 허용 창이 뜨거나 앱이 꺼지지 않는지, 통화 뒤 광고가 뜬다면 소리가 스피커에서 나는지.

### Simon 이 정할 것 · 막힌 것
- [PR #29](https://github.com/Simon-YHKim/eject-button/pull/29)(개인정보 처리방침)와 [PR #36](https://github.com/Simon-YHKim/eject-button/pull/36)(도움말 페이지). 머지하면 바로 공개된다.
- iOS 구독 가격, 은행 계좌와 세금 양식, EU 판매자 여부.
- 시험용 브랜치 `trial/app-store-shots`, `trial/ipad-black`, `trial/ios-earpiece` 를 지울지.
- 나머지는 아래 26.12.26 00:44 블록과 같다.

---

## 26.12.26 15:12 / 첫 TestFlight 업로드, 진짜 iPhone 테스트 시작

새 앱(Expo, Android + iOS)이 `main` 에 있다. 코드는 `mobile/`, 설명은 `mobile/README.md` · `mobile/DESIGN.md`, 출시 절차는 `mobile/RELEASE.md`, 결정은 `DECISIONS.md`.
Play 에 올라간 앱은 여전히 `app/` 에서 만든 1.7.5(1092)다. 새 앱은 스토어에 공개하지 않았고, iOS 만 TestFlight 내부 테스트에 있다.

### 이번에 한 것
- [PR #37](https://github.com/Simon-YHKim/eject-button/pull/37) 머지.
- GitHub 환경 `testflight` 를 만들었다. `main` 에서만 쓸 수 있고 실행마다 Simon 이 승인한다. App Store Connect API 키 값 네 개는 Simon 이 직접 넣었다.
- **서명과 업로드가 처음으로 돌았고 성공했다**(실행 51902624753, 빌드 2.0.0 (5)). TestFlight 의 내부 그룹 "내부 테스트"(자동 배포)에 Simon 을 넣었고 상태는 "테스트 중" 이다. 빌드는 90일 뒤 만료된다.

### 다음 1개
**Simon:** iPhone 의 TestFlight 에서 "비상탈출" 을 설치하고 전화 화면을 확인한다: 지금 부르기, 받은 뒤의 통화 화면, 10초를 고르고 잠근 화면, 사진이 있는 연락처. 진짜 iPhone 의 전화 화면은 아직 아무도 보지 못했다.

### Simon 이 정할 것 · 막힌 것
- [PR #29](https://github.com/Simon-YHKim/eject-button/pull/29)(개인정보 처리방침)와 [PR #36](https://github.com/Simon-YHKim/eject-button/pull/36)(도움말 페이지). 머지하면 바로 공개된다.
- iOS 구독 가격, 은행 계좌와 세금 양식, EU 판매자 여부.
- 나머지는 아래 26.12.26 00:44 블록과 같다.

---

## 26.12.26 13:33 / App Store 스크린샷, 13인치 아이패드 배치, 아이패드 검은 화면의 원인

새 앱(Expo, Android + iOS)이 `main` 에 있다. 코드는 `mobile/`, 설명은 `mobile/README.md` · `mobile/DESIGN.md`, 출시 절차는 `mobile/RELEASE.md`, 결정은 `DECISIONS.md`.
Play 에 올라간 앱은 여전히 `app/` 에서 만든 1.7.5(1092)다. 새 앱은 아직 어디에도 배포하지 않았다.

### 이번에 한 것
- [PR #35](https://github.com/Simon-YHKim/eject-button/pull/35) 머지: TestFlight 업로드 준비와 App Store 글. "1분" 을 고르고 알림을 허용하는 순간 앱이 먼저 활성화되면 25초로 줄어들 수 있던 것도 막았다.
- [PR #37](https://github.com/Simon-YHKim/eject-button/pull/37): 세로로 세운 13인치 아이패드는 이제 한 칸 배치다. App Store 스크린샷 12장을 `mobile/store/app-store/ko/screenshots` 에 넣었다(아이폰 17, 17 Pro Max, 13인치 아이패드. 시뮬레이터에서 찍었고 전화 화면은 없다).
- **CI 의 아이패드에서 앱이 까맣게 나온 적이 있다. 앱 버그가 아니다.** 기록에 남은 56번의 실행 중 2번이고, 둘 다 화면을 돌린 직후에 앱을 껐다 켰다. 그 2번에만 iOS 가 앱을 여는 전환이 없었고, 앱은 떠 있는데 화면과 터치가 연결되지 않았다. 화면을 돌린 뒤 바로 다시 켜지 않게 `mobile/.maestro/ios.yaml` 의 순서를 바꿨다. 실제 아이패드에서는 확인하지 않았다.

### 다음 1개
**Simon:** `mobile/RELEASE.md` 6번대로 App Store Connect API 키를 만들고 저장소의 `testflight` 환경에 넣는다. 관리자 키라서 대신 만들지 않는다. 그러면 TestFlight 에 올려 아이폰에서 진짜 전화 화면을 볼 수 있다.

### Simon 이 정할 것 · 막힌 것
- [PR #29](https://github.com/Simon-YHKim/eject-button/pull/29)(개인정보 처리방침)와 [PR #36](https://github.com/Simon-YHKim/eject-button/pull/36)(도움말 페이지, App Store 지원 주소로 쓸 곳). 머지하면 바로 공개되므로 Simon 이 읽고 정한다. 둘 다 App Store 심사에 필요하다.
- 아이폰이 있는지, iOS 구독 가격, 은행 계좌와 세금 양식, EU 판매자 여부.
- 나머지는 아래 26.12.26 00:44 블록과 같다.

### 함정
- 시험 기록의 요소 목록에는 Google 광고 동의 창("My data preferences")이 늘 들어 있다. SDK 가 미리 만들어 숨겨 둔 것이고, 화면에 뜬 것이 아니다.
- 맥이 모자라면 iOS 작업이 15분 뒤 `cancelled` 로 끝난다(단계 0개). 코드 문제가 아니므로 `gh run rerun <id> --failed` 로 다시 건다.

---

## 26.12.26 10:47 / TestFlight 업로드 준비, 실제 아이폰용 빌드 성공, App Store 글

새 앱(Expo, Android + iOS)이 `main` 에 있다. 코드는 `mobile/`, 설명은 `mobile/README.md` · `mobile/DESIGN.md`, 출시 절차는 `mobile/RELEASE.md`, 결정은 `DECISIONS.md`.
Play 에 올라간 앱은 여전히 `app/` 에서 만든 1.7.5(1092)다. 새 앱은 아직 어디에도 배포하지 않았다.

### 이번에 한 것
- [PR #34](https://github.com/Simon-YHKim/eject-button/pull/34) 머지. 아이폰 17 과 아이패드 녹화에서 시작할 때의 검은 화면이 사라진 것을 확인했다.
- **`testflight.yml`**: 실제 아이폰용으로 빌드하고, `main` 에서 직접 시작하면 서명해서 TestFlight 에 올린다. 빌드는 GitHub 의 맥에서 성공했다(실행 51876768593). **서명과 업로드는 키가 없어서 아직 한 번도 돌지 않았다.**
- 사진 보관함 안내 문구를 넣었다. Expo 에 든 `expo-file-system` 이 사진 기능을 참조해서, 문구가 없으면 Apple 이 업로드를 거절한다(ITMS-90683).
- iOS 26.1 보다 낮은 아이폰에서 "1분" 이 보이지 않던 것을 고쳤다. 고를 때 알림 권한을 묻는다. 단위 테스트로만 확인했다.
- App Store 용 한국어 글과 영어 심사 메모를 썼다(`mobile/store/app-store`). 실제 아이폰에서 본 화면과 맞춰 본 뒤에 쓴다.

### 다음 1개
**Simon:** `mobile/RELEASE.md` 6번대로 App Store Connect API 키를 만들고 저장소의 `testflight` 환경에 넣는다. 관리자 키라서 대신 만들지 않는다. 그러면 TestFlight 에 올려 아이폰에서 진짜 전화 화면을 볼 수 있다.

### Simon 이 정할 것 · 막힌 것
- 아이폰이 있는지, iOS 구독 가격, 은행 계좌와 세금 양식.
- 개인정보 처리방침에 아이폰 앱이 있어야 한다. 없으면 Apple 이 거절한다. PR #29 에 초안을 넣었다. 머지하면 바로 공개되므로 Simon 이 읽고 정한다.
- 나머지는 아래 26.12.26 00:44 블록과 같다.

### 함정
- 맥이 모자라면 iOS 작업이 15분 뒤 `cancelled` 로 끝난다(단계 0개). 코드 문제가 아니므로 `gh run rerun <id> --failed` 로 다시 건다.

---

## 26.12.26 09:07 / App Store Connect 에 앱 등록, iOS 시작 때 검은 화면의 원인 확인

새 앱(Expo, Android + iOS)이 `main` 에 있다. 코드는 `mobile/`, 설명은 `mobile/README.md` · `mobile/DESIGN.md`, 출시 절차는 `mobile/RELEASE.md`, 결정은 `DECISIONS.md`.
Play 에 올라간 앱은 여전히 `app/` 에서 만든 1.7.5(1092)다. 새 앱은 아직 어디에도 배포하지 않았다.

### 이번에 한 것
- **App Store Connect 에 앱 "비상탈출" 을 만들었다**(Apple ID 6852265824, 기본 언어 한국어, SKU `ejectbutton-ios`, 전체 액세스). Simon 이 유료 앱 계약에 동의했고, 상태는 "사용자 정보 대기 중" 이다. 중국 본토를 뺀 174개 국가에서 쓸 수 있게 정했다. 아직 아무것도 제출하지 않았다.
- iOS 녹화에서 스플래시 앞에 검은 화면이 1~2초 나왔다. **앱이 아니라 CI 빌드의 문제다.** 서명이 없는 앱은 iOS 가 시작 화면 파일을 읽지 않는다(로그: `Security error -67056 reading resource from bundle`). 같은 앱에 임시 서명만 붙이면 검은 화면이 사라진다. `mobile.yml` 이 이제 시뮬레이터용 앱에 임시 서명을 붙인다.
- 서명한 앱의 아이폰 17 녹화에서 새 움직임을 확인했다: 스플래시에서 버튼이 제자리로 옮겨 가고, 사람이 문으로 나갔다가 다시 들어온다.

### 고치지 않은 것
- iOS 의 시작 화면은 빨간색이 조금 진하고(201, 0, 16), 앱이 뜨면서 원래 색(185, 24, 32)이 된다. 그림에 색 공간을 적어도, sRGB 로 정한 단색 배경도 똑같아서 iOS 가 그리는 방식이다. 시뮬레이터에서만 봤다.
- 앱의 테마를 폰과 다르게 고르면 스플래시는 폰의 테마로 나온다. Android 에서 앱 전체의 어둡기를 바꾸면(`setApplicationNightMode`) 맞출 수 있지만, 그러면 앱이 그린 전화 화면도 폰의 진짜 전화 화면과 달라질 수 있어서 쓰지 않는다.

### 다음 1개
**Simon:** [App Store Connect 의 비즈니스](https://appstoreconnect.apple.com/business)에서 은행 계좌와 세금 양식(대한민국 · 미국)을 채운다. 금융 정보라서 대신 입력하지 않는다. 구독을 팔려면 필요하다.

### Simon 이 정할 것 · 막힌 것
- 아이폰이 있는지. 진짜 iOS 전화 화면은 아이폰에서만 볼 수 있다.
- iOS 구독 `eject_premium_monthly` 의 가격.
- 나머지는 아래 26.12.26 00:44 블록과 같다: Clarity 가림 설정, PR #29, Android 내부 테스트 시기, 스토어 정책 위험.

---

## 26.12.26 07:57 / 시작 화면 · 전화 전환 · 시트 움직임 수정, Apple 계약 · 처리방침 PR 은 Simon 대기

새 앱(Expo, Android + iOS)이 `main` 에 있다. 코드는 `mobile/`, 설명은 `mobile/README.md` · `mobile/DESIGN.md`, 출시 절차는 `mobile/RELEASE.md`, 결정은 `DECISIONS.md`.
Play 에 올라간 앱은 여전히 `app/` 에서 만든 1.7.5(1092)다. 새 앱은 아직 어디에도 배포하지 않았다.

### 이번에 한 것 ([PR #33](https://github.com/Simon-YHKim/eject-button/pull/33))
`mobile/DESIGN.md` 의 움직임 표를 에뮬레이터 녹화와 한 장면씩 비교했다. 카운트다운, 취소 버튼, 스위치는 표대로 움직였다. 아래는 달라서 고쳤다.
- 앱 시작: 사라지는 스플래시 버튼과 앱 버튼이 겹쳐 두 개로 보였다. 이제 앱의 첫 장면이 스플래시와 똑같고, 거기서 버튼이 제자리로 옮겨 간다(`src/ui/splash.ts`).
- 첫 화면: 사람이 문으로 뛰어 들어오는 동작이 스플래시에 가려졌다. 스플래시가 사라진 뒤에 시작한다.
- 지금 전화 받기: 전화 화면이 어두운 덮개보다 먼저 떴다. 덮개가 다 커진 뒤(240ms)에 전화를 시작하고, 그 사이 앱을 떠나면 바로 시작한다.
- 시트(Android): 72dp 위에서 멈췄다가 떨어졌다. 한 번에 제자리로 올라온다.
- Android 기본 테마를 "폰 설정 따르기"로 바꿨다. 어두운 폰에서 검은 스플래시 다음에 밝은 화면이 번쩍였다. **테마를 고른 적 없는 기존 사용자도 업데이트하면 폰 설정을 따르게 된다.**

### 확인
- `npm run check` 193개, 엔진 테스트 141개 통과. CI 의 `check` · `android` · `ios` 통과.
- 녹화로 확인: Android 16(밝게, 어둡게, 가로, 동작 줄이기, 흔들기를 켠 채 앱을 지웠다가 다시 열기), Android 10 과 17(첫 시작과 첫 전화), 태블릿 크기(시작).
- iOS(CI 녹화, 아이폰 17 · 아이패드 A16): 스플래시와 앱 첫 장면의 버튼이 같은 자리, 같은 크기로 이어진다. 다만 스플래시 앞에 검은 화면이 1~2초 나온다. 시뮬레이터 로그에 `Snapshot generation request … rejected due to the app being denylisted` 가 있다. 이번 변경과는 무관하고 원인은 따로 조사한다.

### 다음 1개
**Simon:** [App Store Connect 의 비즈니스](https://appstoreconnect.apple.com/business)에서 "유료 앱 계약" 줄의 "약관 보기 및 동의하기". 계정 소유자의 법적 동의라서 대신 누르지 않는다.
그다음 Claude 가 앱 "비상탈출" 을 만든다(기본 언어 한국어, 중국 본토 제외).

### Simon 이 정할 것 · 막힌 것
아래 26.12.26 00:44 블록과 같다: Clarity 가림 설정, PR #29, Android 내부 테스트 시기, 스토어 정책 위험, 은행 계좌와 세금 양식, 아이폰이 있는지.

### 참고
- 움직임은 사진으로 확인할 수 없다. 바꾸면 녹화해서 본다. iOS 의 시작 장면은 CI 결과 `ios-screens` 의 `start.mp4` 에 있다.
- 스플래시가 실제로 사라지는 시점은 앱이 알 수 없다. 그 시점에 맞추는 동작을 만들지 않는다.

---

## 26.12.26 06:09 / 작은 화면 · 화면 회전 · iOS 상태 표시줄 수정, Apple 계약 · 처리방침 PR 은 Simon 대기

새 앱(Expo, Android + iOS)이 `main` 에 있다. 코드는 `mobile/`, 설명은 `mobile/README.md` · `mobile/DESIGN.md`, 출시 절차는 `mobile/RELEASE.md`, 결정은 `DECISIONS.md`.
Play 에 올라간 앱은 여전히 `app/` 에서 만든 1.7.5(1092)다. 새 앱은 아직 어디에도 배포하지 않았다.

### 이번에 한 것 ([PR #32](https://github.com/Simon-YHKim/eject-button/pull/32))
- 작은 화면: 360×780 dp 에서 일본어나 1.3배 글자를 쓰면 홈 화면 마지막 줄이 광고에 가려졌다. 자리가 모자라면 빨간 버튼이 먼저 줄어든다(최소 132 dp).
- 화면 회전: 앱을 켠 채 가로로 돌리면 선택 칸이 좁아졌다(Android · iOS). Yoga 는 `flex: 1` 의 기준값을 처음 한 번만 계산한다. 방향에 따라 바뀌는 칸에는 `layout.ts` 의 `pane` 을 쓴다.
- iOS 어두운 테마: 시계와 배터리가 검은 배경에 검은색이었다. `UIViewControllerBasedStatusBarAppearance` 를 켜고 `_layout.tsx` 의 `statusBarStyle` 로 정한다.
- 아이패드에는 없는 동작 버튼과 뒷면 탭 안내를 뺐다. 첫 화면 제목은 모든 언어에서 문장 단위로 줄을 바꾼다.
- CI 의 iOS 시험이 아이폰 17 과 아이패드(A16)에서 화면을 13장씩 찍는다(가로, 어두운 테마, 시트, 설정 안쪽 화면 포함).

### 확인
- `npm run check` 192개 통과. CI 의 `check` · `android` · `ios` 통과.
- CI 의 아이폰 · 아이패드 사진에서 위 수정을 눈으로 확인했다. 작은 화면과 회전은 Android 16 에뮬레이터에서 고치기 전과 뒤를 비교했다.
- 320×568 dp 에서는 "언제" 부터, 360×640 dp 에서는 마지막 줄을 보려면 여전히 스크롤해야 한다.

### 다음 1개
**Simon:** [App Store Connect 의 비즈니스](https://appstoreconnect.apple.com/business)에서 "유료 앱 계약" 줄의 "약관 보기 및 동의하기". 계정 소유자의 법적 동의라서 대신 누르지 않는다.
그다음 Claude 가 앱 "비상탈출" 을 만든다(기본 언어 한국어, 중국 본토 제외).

### Simon 이 정할 것 · 막힌 것
아래 26.12.26 00:44 블록과 같다: Clarity 가림 설정, PR #29, Android 내부 테스트 시기, 스토어 정책 위험, 은행 계좌와 세금 양식, 아이폰이 있는지.

### 참고
- CI 는 통과해도 화면이 이상할 수 있다. iOS 화면을 바꾸면 실행 결과의 `ios-screens` 를 받아서 직접 본다.
- `ios` 검사는 이제 한 시간쯤 걸린다.

---

## 26.12.26 02:33 / "메시지 보내기" 작동, Apple 계약 · 처리방침 PR 은 Simon 대기

새 앱(Expo, Android + iOS)이 `main` 에 있다. 코드는 `mobile/`, 설명은 `mobile/README.md` · `mobile/DESIGN.md`, 출시 절차는 `mobile/RELEASE.md`, 결정은 `DECISIONS.md`.
Play 에 올라간 앱은 여전히 `app/` 에서 만든 1.7.5(1092)다. 새 앱은 아직 어디에도 배포하지 않았다.

### 이번에 한 것
- 앱이 그린 수신 화면 세 가지(픽셀 · One UI · One UI 9)에서 "메시지 보내기"를 누르면 거절 문구 목록이 열린다. One UI 는 쓸어 올려도 열린다. 문구를 고르면 전화가 거절되고, 문자는 나가지 않는다. 뒤로 가기나 바깥을 누르면 닫힌다.
- 문구는 폰의 전화 서비스(`com.android.server.telecom`)에서 앱 언어로 읽는다. 그래서 새 번역이 없다.
- 모양은 Android 16 에뮬레이터에 건 진짜 전화의 구글 전화 앱과, 갤럭시 통화 앱(One UI 9)의 자원 값에 맞췄다.
- Android 16 에뮬레이터에서 한국어 · 영어 · 일본어 · 중국어(번체) · 스페인어 · 힌디어로 확인했다. 엔진 테스트 141개, `npm run check` 189개 통과.

### 다음 1개
**Simon:** [App Store Connect 의 비즈니스](https://appstoreconnect.apple.com/business)에서 "유료 앱 계약" 줄의 "약관 보기 및 동의하기". 계정 소유자의 법적 동의라서 대신 누르지 않는다(02:07 확인: 아직 대기 중).
그다음 Claude 가 앱 "비상탈출" 을 만든다(기본 언어 한국어, 중국 본토 제외).

### Simon 이 정할 것 · 막힌 것
아래 26.12.26 00:44 블록과 같다: Clarity 가림 설정, PR #29, Android 내부 테스트 시기, 스토어 정책 위험, 은행 계좌와 세금 양식, 아이폰이 있는지.

### 알려진 한계
- 갤럭시의 통화 앱은 거절 문구를 자기 통화 설정에 따로 둔다. 그래서 목록의 문구가 진짜 통화와 다를 수 있다. 사용자가 직접 쓴 문구는 어느 폰에서도 읽을 수 없다.
- 이 목록은 갤럭시 실기기에서 아직 시험하지 않았다. One UI 9 는 내비게이션 바를 숨기므로, 제스처 내비게이션에서 쓸어 올리기가 시스템 동작과 겹치는지 봐야 한다.

---

## 26.12.26 00:44 / 출시 워크플로를 새 앱으로 전환, 처리방침 PR 대기, Apple 계약 대기

새 앱(Expo, Android + iOS)이 `main` 에 있다. 코드는 `mobile/`, 설명은 `mobile/README.md` · `mobile/DESIGN.md`, 출시 절차는 `mobile/RELEASE.md`, 결정은 `DECISIONS.md`.
Play 에 올라간 앱은 여전히 `app/` 에서 만든 1.7.5(1092)다. 새 앱은 아직 어디에도 배포하지 않았다.

### 지금까지
- [PR #27](https://github.com/Simon-YHKim/eject-button/pull/27) 머지(26.12.26 00:16). 마지막 커밋에서 CI 세 개(`check` · `android` · `ios`)가 모두 통과했다.
- Apple 에 앱 ID `com.simonykim.ejectbutton` 을 등록했다. 켠 기능은 Time Sensitive Notifications 하나다.
- App Store Connect 의 앱은 만들지 못했다. 유료 앱 계약의 새 버전에 동의해야 새 앱을 만들 수 있다고 나온다.
- `release-aab.yml` 이 새 앱을 만든다. 같은 검사를 이 PC 에서 만든 출시 빌드(1093, 업로드 키 없음)에 돌려 통과했다: 결제 9.1.0, 이름이 바뀐 클래스 84.9%, 16 KB. 워크플로 자체는 아직 실행하지 않았다.
- Android 16 에뮬레이터에서 1.7.5(1092)를 이 빌드로 업데이트했다. 발신자 · 10초 · 다크 모드 · 언어 · 진동 · 숨긴 발신자 · 예전 기록 · 계산기 위장이 이어지고, 화면을 꺼도 울리고, 위장을 끄면 원래 아이콘으로 돌아온다.
- 개인정보처리방침을 두 버전의 코드와 대조해 고쳤다: [PR #29](https://github.com/Simon-YHKim/eject-button/pull/29). 머지하면 바로 공개되므로 열어 두었다.

### 다음 1개
**Simon:** [App Store Connect 의 비즈니스](https://appstoreconnect.apple.com/business)에서 "유료 앱 계약" 줄의 "약관 보기 및 동의하기". 계정 소유자의 법적 동의라서 대신 누르지 않는다.
그다음 Claude 가 앱 "비상탈출" 을 만든다(기본 언어 한국어, 중국 본토 제외).

### Simon 이 정할 것
- **Clarity 가림 설정(지금 Play 에 있는 1.7.5 의 문제):** 홈 화면과 기록 화면의 발신자 이름이 화면 기록에 보일 수 있다. Clarity 의 Settings → Masking 을 Strict 로 바꾼다. 지금 설정은 확인하지 못했다.
- PR #29 를 읽고 머지할지. Play Console 의 데이터 보안 답변도 `docs/play-data-safety.md` 와 맞춘다.
- Android 새 앱을 언제 내부 테스트에 올릴지. `release-aab.yml` 을 버전 2.0.0 으로 실행하면 된다.
- 스토어 정책 위험: "갤럭시/픽셀 스타일" 이름과 모양, `docs/play-policy-declarations.md` 98행의 "to impersonate as" 문구.

### 막힌 것
- iOS: 위 계약. 구독을 팔려면 같은 화면의 은행 계좌와 세금 양식(대한민국 · 미국)도 필요하다.
- 아이폰 실기기 시험: 아이폰이 있는지 아직 모른다. CallKit 수신 화면은 시뮬레이터에서 울리지 않는다.

### 알려진 한계
- 앱이 그린 수신 화면의 "메시지 보내기"는 모양만 있다. 예전 앱도 같다. "내 폰 전화 화면" 스타일에서는 폰의 버튼이 그대로 작동한다. (26.12.26 02:33 에 해결)

### 참고
- GitHub 의 macOS 서버가 모자라면 `ios` 검사가 15분 뒤 `cancelled` 로 끝난다. `gh run rerun <id> --failed` 로 다시 돌린다.
- `app/` 이 바뀐 채 `main` 에 들어가면 `build-debug.yml` 이 예전 앱의 시험판을 공개한다. 원하지 않으면 머지 커밋에 `[skip ci]` 를 쓴다.

---

## 26.12.25 22:27 / 갤럭시 실기기 시험, One UI 9 화면 새로 맞춤, 거절 메시지 차단

브랜치 `claude/expo-ios-migration`, [PR #27](https://github.com/Simon-YHKim/eject-button/pull/27). 새 앱은 `mobile/`, 기존 앱 `app/` 의 동작은 그대로다(주석과 테스트의 예시 번호만 바꿨다).
설명은 `mobile/README.md` · `mobile/DESIGN.md`, 출시 절차는 `mobile/RELEASE.md`, 결정은 `DECISIONS.md`.

### Simon 이 정한 것 (26.12.25 18:42)
- 갤럭시(SM-S948N)에 시험 앱을 설치해 시험해도 된다. Play 에서 받은 앱은 건드리지 않는다.
- Apple Developer 계정은 있고 로그인도 되어 있다.
- 통화 직후 전면 광고는 유지한다.
- PR #27 은 남은 일을 모두 끝낸 뒤 머지한다.

### 이번에 한 것
- 갤럭시(One UI 9, Android 17)의 진짜 통화 화면을 재서 갤럭시 스타일을 새로 그렸다(`OneUi9Style.kt`). 나란히 놓으면 1~4 px 차이다(키패드 포함).
- 가짜 전화를 "메시지로 거절"하면 시스템이 연락처 번호로 진짜 문자를 보내려 했다. 막았다.
  Android 16 에뮬레이터에서 고치기 전에는 시스템이 전송을 시도하다 SIM 없는 계정이라 멈췄고(`Couldn't send SMS message: Invalid SubId`), 고친 뒤에는 시도 자체가 없다.
- "이 폰의 진짜 전화 화면" 에서 삼성 전화 앱이 "번호정보 없음" 을 크게 보여 줬다. 이제 번호를 넘긴다.
- Android 17 에서 발신 계정 스위치가 옮겨간 화면(`com.android.server.telecomui`)도 연다.
- 대기 중 진행 고리의 위쪽과 오른쪽 끝이 잘려 보이던 것을 고쳤다.
- 중국 · 인도 · 멕시코의 지어낸 번호를 쓰는 사람이 없어 보이는 대역으로 바꾸고, 일본에서는 무료 전화 대역과 겹치는 080-0 을 뺐다. 갤럭시에서는 이 번호가 통화 기록에 남는다.
- 울리는 동안 내비게이션 바는 삼성 폰에서만 숨긴다. 순정 Android 17 에서는 "전체 화면 보기" 안내가 전화를 덮었다.
- 볼륨 버튼 순서를 녹화하면 폰 볼륨까지 바뀌던 것을 막았다. 시트가 열리면 React Native 가 버튼을 뗀 순간만 앱에 넘겨서다.
  자동 테스트로는 재현하지 못해 Android 16 에뮬레이터에서 확인했다(볼륨 3 유지, 누름 3번 기록).
- 연락처에서 고른 사람이 "이 폰의 진짜 전화 화면" 으로 울리면 삼성 전화 앱에 이름이 두 번 나왔다. 전화 앱이 주소록에서 같은 이름을 찾을 때만 이름을 빼고 넘긴다. 연락처가 지워졌거나 이름을 바꿔 저장했으면 우리가 정한 이름이 나온다.
- 볼륨 버튼 대기 중에 시트를 열면 길게 눌러도 볼륨이 바뀌지 않던 것을 고쳤다(Android 16 에뮬레이터에서 확인).
- CI 의 iOS 시험이 느린 시뮬레이터 때문에 실패했다. 시뮬레이터를 빌드 전에 켜고, 앱 초기화와 다시 켜는 단계를 빼고, 기다리는 시간을 늘렸다. Android 시험이 매번 받던 Robolectric 파일 540 MB 는 캐시한다.

### 테스트
`npm run check` 189개, 엔진 테스트 134개 통과. 교차 리뷰를 두 번 해서 확인된 13건과 8건을 고쳤다. CI 결과는 PR 에서 본다.

### 갤럭시에서 확인한 것
- 화면을 끄고 잠근 채: 울림, 받기, 끊은 뒤 잠금 화면으로 복귀. 볼륨 버튼 3번으로 울림, 1분 지연(61초 뒤 울림). 잠근 채 10초 지연.
- 사진 배경. 잠금이 풀린 상태에서는 "전체 화면 보기" 안내 없이 울린다.
- "이 폰의 진짜 전화 화면" 은 삼성 전화 앱에서 울리고 **폰에 설정한 통화 배경이 그대로 나온다.** 연락처에 없는 사람은 번호가 크게, 이름이 작게 나온다. 연락처에서 고른 사람은 이름이 크게, 번호가 작게 나온다.
- 앱에서 발신 계정 스위치 화면이 바로 열리고, 켜고 돌아오면 이어진다.
- 흔들기: 대기 중에 가속도 센서에 연결된다.
- 자동 통화 녹음을 켠 갤럭시에서는 "이 폰의 진짜 전화 화면" 으로 온 가짜 전화도 받으면 녹음된다. 설정 화면에 안내를 넣었다.

### 확인 못 한 것
- 갤럭시: 폰을 실제로 흔들어 울리는 것, 사진을 저장한 연락처.
- 아이폰 실기기, 구매, 헤드셋 버튼, Doze 중 긴 지연.

### 다음 1개
Simon 이 맡긴 Apple 앱 등록(앱 ID, App Store Connect 의 "비상탈출")을 하고 TestFlight 로 아이폰에서 시험한다. 순서는 `mobile/RELEASE.md` 5절.
갤럭시 시험은 끝났다. 시험 앱, 시험 통화 기록 19건, 그 녹음 1건을 지웠다.

### Simon 이 정한 것 (26.12.25 21:35)
- Apple 라이선스 계약에 동의했다. 앱 등록을 맡겼다.
- 아이폰 앱 이름도 Android 와 같은 "비상탈출" 이다.

### Simon 이 할 일
- 아이폰이 있는지 알려 준다. 없으면 CallKit 수신 화면은 확인할 수 없다.
- "갤럭시/픽셀 스타일" 이름과 모양의 스토어 정책 위험, `docs/play-policy-declarations.md` 98행의 "to impersonate as" 문구.
- 개인정보처리방침 · Play 데이터 보안 답변 갱신(`mobile/RELEASE.md` 2절).

### 자료 위치 (이 PC에만 있음, git 제외)
`_local/tools/`: `engine.sh`(엔진 테스트), `shots.sh`(스타일별 그림), `sign.sh`, `lib.sh` · `ui.py`(에뮬레이터 조작), `galaxy.sh` · `galaxy-build.sh` · `lab.sh`(갤럭시 시험), `reply.sh`(메시지로 거절), `ringfilm.sh`(울리는 순간 녹화).
`_local/galaxy-ref/`: 진짜 삼성 화면 캡처. 공개 저장소이므로 커밋하지 않는다.
에뮬레이터는 `eject_test_api29`(5582) · `eject_test_api36`(5580) · `eject_test_api37`(5584)만 쓴다.

---

## 26.12.25 18:14 / PR #27 리뷰 반영, Android 10·16·17 확인

브랜치 `claude/expo-ios-migration`. 새 앱은 `mobile/`, 기존 앱 `app/` 은 그대로다.
설명은 `mobile/README.md` · `mobile/DESIGN.md`, 출시 절차는 `mobile/RELEASE.md`, 결정은 `DECISIONS.md`.

### 이번에 한 것
- 교차 리뷰(사진 · 스타일 · Swift/계약 · 문구)를 끝내고 지적을 고쳤다. 커밋 `ce678a1`.
  밝은 사진 위 글자 대비, 대기 중 사진 교체, 메뉴가 키패드를 가림, 작은 창에서 입력한 숫자가 안 보임, 1.7.5 연락처 발신자 인식, iOS 실패/취소 구분.
- Android 17 에서 찾은 문제 둘을 고쳤다. 커밋 `959288a`.
  ① 알림 등 아이콘이 아닌 경로로 연 뒤 뒤로 가기를 누르면 광고 WebView 가 앱을 죽였다(대기 중인 전화 포함).
  ② 발신 계정 목록이 다른 앱(`com.google.android.telecomui`)으로 옮겨갔다. 시험한 이미지에서는 공개 설정 화면이 목록을 열다 죽어서, 앱이 목록을 바로 연다.
- PR #27 에 달린 Codex 리뷰 4건을 확인했다.
  - 고침: Android 에서 구독을 취소하면 "지금은 구독할 수 없어요" 가 떴다. 라이브러리가 취소를 리스너로만 알린다.
  - 고침: 통화 화면이 "이 폰의 진짜 전화 화면" 이면 벨소리 · 진동 스위치가 아무 일도 하지 않아 숨겼다.
  - 문제 아님: 구독 offer token 은 라이브러리(openiap-google 4.5.1)가 첫 상품으로 채운다.
  - 문제 아님: 재부팅 뒤 볼륨 버튼 대기는 이어진다. `specialUse` 를 함께 쓰면 Android 15 의 제한에 걸리지 않는다(AOSP 15·16 소스, Android 16·17 에뮬레이터 재부팅으로 확인).

### 확인한 것
- `npm run check` 통과(테스트 187개, 이번 수정 포함). 엔진 테스트 128개 통과(`959288a`). 그 뒤 엔진은 주석만 바뀌었다.
- Android 10 에뮬레이터: 1.7.5(1092)에서 업데이트하면 발신자 · 시간 · 테마 · 언어 · 진동 · 숨긴 기본 발신자가 이어진다. 화면을 끈 채 흔들면 전화가 온다.
- CI: `959288a` 에서 check · android · ios 통과. `7534d09` 의 iOS 작업은 GitHub 맥 러너가 모자라 시작하지 못했다(코드 문제 아님). 마지막 커밋의 결과는 PR 에서 본다.
- Android 16 에뮬레이터: 3버튼 내비게이션, 시스템 사진 선택기, 대기 중 사진 교체, 새하얀 사진, 통화 중 메뉴, 재부팅 뒤 화면 꺼진 채 볼륨 버튼으로 울림.
- Android 17 에뮬레이터(16 KB 페이지, 오디오 제한 강제): 첫 실행, 화면 꺼진 채 10초 뒤 울림, 폰 자체 전화 화면으로 받기/끊기, 갤럭시 스타일 울림, 뒤로 가기 3회.

### 확인 못 한 것
- 삼성 실기기. "이 폰의 진짜 전화 화면" 에서 폰의 통화 배경이 나오는지는 추정이다.
- 아이폰 실기기. CallKit 수신 화면은 시뮬레이터에서 울리지 않는다.
- 구매, 헤드셋 버튼, Doze 중 긴 지연.
- 사진 선택기가 열린 동안 Android 가 앱을 종료하면 고른 사진이 사라진다(다시 고르면 된다). 고치지 않고 주석으로 남겼다.

### 다음 1개
[PR #27](https://github.com/Simon-YHKim/eject-button/pull/27) 의 CI 를 확인하고 Simon 이 머지 여부를 정한다. 변경이 크고 새 권한이 있어 자동 머지하지 않는다.

### Simon 결정이 필요한 것
- 무선 연결된 갤럭시(SM-S948N)에 설치해 시험해도 되는지. 답이 없어 건드리지 않았다. 안 정하면 삼성 지원은 "미확인" 으로 남는다.
- iOS: Apple Developer 가입, 아이콘 아래 앱 이름(통화 화면에 그대로 보인다), iOS 용 AdMob ID.
- 통화 직후 전면 광고 유지 여부(`mobile/src/app/_layout.tsx` 의 `SHOW_AD_AFTER_CALL`).
- "갤럭시/픽셀 스타일" 이름과 모양의 스토어 정책 위험, `docs/play-policy-declarations.md` 98행의 "to impersonate as" 문구.
- 개인정보처리방침 · Play 데이터 보안 답변 갱신(`mobile/RELEASE.md` 2절).

### 자료 위치 (이 PC에만 있음, git 제외)
`_local/tools/`: `engine.sh`(엔진 테스트), `shots.sh`(스타일별 그림), `sign.sh`, `lib.sh`, `ui.py`.
에뮬레이터는 `eject_test_api29`(5582) · `eject_test_api36`(5580) · `eject_test_api37`(5584)만 쓴다.

---

## 26.12.25 16:18 / Expo 앱(Android·iOS) 구현 완료, PR 전 (사용 한도로 중단)

브랜치 `claude/expo-ios-migration`, origin 에 push 됨. 새 앱은 `mobile/`, 기존 앱 `app/` 은 그대로다.
설명은 `mobile/README.md` · `mobile/DESIGN.md`, 출시 절차는 `mobile/RELEASE.md`, 결정은 `DECISIONS.md`.

### 완료
- 새 화면 · 모션 · 반응형 배치 · 7개 언어 · 광고/구매/통계 · 통화 엔진(Kotlin, Swift).
- 통화 화면: 이 폰의 전화 앱(Telecom), 갤럭시 스타일(One UI 7·8.0 / 8.5 / 9 를 안드로이드 버전으로 고름), 픽셀 스타일(밀기 / 버튼). iOS 는 CallKit.
- 통화 배경: 우리가 그리는 화면에 사용자가 고른 사진을 깐다. 폰에 설정된 통화 배경을 읽는 권한은 안드로이드에도 iOS 에도 없다.
- CallKit 이 응답하지 않으면 버튼이 죽던 문제 수정. 3버튼 내비게이션 사이로 글자가 비치던 문제 수정.

### 확인한 것
- `npm run check` 통과(테스트 181개), 엔진 테스트 121개 통과 (커밋 `4616c80` 기준, 로컬).
- CI: `cea269d` 에서 check · android · ios 통과. **`4616c80` 의 CI 는 아직 못 봤다**(Swift 변경 포함).
- Android 10 에뮬레이터, 릴리스 빌드: 사진 고르기 · 고르지 않고 닫기 · 사진 배경으로 울림/통화/키패드 · 기본 배경으로 되돌리면 파일 삭제.

### 확인 못 한 것
- 삼성 실기기. "이 폰의 진짜 전화 화면" 에서 폰의 통화 배경이 나오는지는 추정이다.
- 아이폰 실기기. CallKit 수신 화면은 시뮬레이터에서 울리지 않는다.
- Android 16: 새 사진 선택기, 3버튼 내비게이션. 에뮬레이터에서 "System UI isn't responding" 이 떠서 보지 못했다.
- Android 17, 구매, 헤드셋 버튼, Doze 중 긴 지연.
- `2636d10..4616c80` 의 교차 리뷰. 시작했다가 한도 때문에 중단했고 결과는 없다.

### 다음 1개
`gh run list --branch claude/expo-ios-migration` 으로 `4616c80` 의 CI 를 확인한다.
그다음: 교차 리뷰(사진 · 스타일 · Swift/계약 · 문구) → Android 16 확인 → `main` 으로 PR. 변경이 크고 새 권한이 있어 자동 머지는 하지 않는다.

### 뺀 것
연락처 사진 원형 표시 · One UI 6 화면 · 동영상 배경 · 다른 제조사 화면(대신 "이 폰의 진짜 전화 화면").

### Simon 결정이 필요한 것
- 무선 연결된 갤럭시(SM-S948N)에 설치해 시험해도 되는지. 답이 없어 건드리지 않았다. 안 정하면 삼성 지원은 "미확인" 으로 남는다.
- iOS: Apple Developer 가입, 아이콘 아래 앱 이름(통화 화면에 그대로 보인다), iOS 용 AdMob ID.
- 통화 직후 전면 광고 유지 여부(`mobile/src/app/_layout.tsx` 의 `SHOW_AD_AFTER_CALL`).
- "갤럭시/픽셀 스타일" 이름과 모양의 스토어 정책 위험, `docs/play-policy-declarations.md` 98행의 "to impersonate as" 문구.
- 개인정보처리방침 · Play 데이터 보안 답변 갱신(`mobile/RELEASE.md` 2절).

### 자료 위치 (이 PC에만 있음, git 제외)
`_local/understand/06-real-call-screens.md` · `08-call-background-raw.md`, `_local/tools/`(`ui.py`, `lib.sh`, `sign.sh`, `shots.sh` + `TmpShotsTest.kt` 로 스타일별 그림 생성). 에뮬레이터는 `eject_test_api36`(5580), `eject_test_api29`(5582)만 쓴다.

---

## 26.12.25 08:37 / Expo·iOS 이전 1단계: 조사와 뼈대까지 (사용 한도로 중단)

브랜치 `claude/expo-ios-migration` (로컬 커밋만, **push 안 함**). 결정은 `DECISIONS.md`.

**요청 범위 (Simon)**: 디자인 파인튜닝 · 모션 · 직관적 UI/UX · 단순화 · 버그 개선 · 반응형 화면 ·
iOS 확대(Expo 등으로 동시 관리) · 실제 안드로이드/iOS 통화 화면 지원 확대 · 한국어 윤문(humanize-korean).
울트라코드(Workflow)로 진행.

### 완료
- 기준선: 기존 앱 `assembleDebug` + `testDebugUnitTest` 통과, 전용 AVD `eject_test_api36`(포트 5580)에서 현재 화면 캡처.
- 코드 전수 분석 3건 + 교차 검증: 버그 98건 중 확정 96, 불확실 2(CALL-05, DI-05), 반박 0. 중복 포함 수치다.
- iOS 가능성 조사 완료. 단, 이 보고서의 교차 검증은 중단돼 **미검증**.
- `mobile/` 뼈대: Expo 58.1.5 · RN 0.88.2, 라이브러리 설치, `expo prebuild -p android` 성공.

### 에뮬레이터에서 직접 재현한 것 (API 36)
- 통화 중 화면을 돌리면 가짜 전화가 사라진다(회전 없이 25초 둔 대조군은 유지).
- 첫 가짜 전화 위에 시스템 안내 "Viewing full screen" 이 덮인다.
- 영어 화면에서도 발신 번호가 "폰 010-…" 으로 나온다.
- 가로 모드 메인에서 발신자·시간·방식 선택이 첫 화면에 안 보인다.

### 아직 안 한 것
- 제품 코드 변경 0건: 버그 수정, 새 화면, 모션, 통화 화면 스타일, iOS 코드, 윤문 모두 미착수.
- `mobile/` 네이티브 빌드 미실행. 공백 경로(`E:/Eject Button`)에서 되는지 모른다.
- 조사 미완: Expo 플랫폼 세부, 실제 통화 화면(One UI · Pixel · iOS · HyperOS 등), iOS 보고서 검증.

### 다음 1개
`mobile/android` 에서 디버그 빌드를 돌려 공백 경로 문제부터 판정한다. 그다음 중단된 조사를 이어받는다:
`_local/tools/eject-understand-research-wf_07b9c977-79b.js`, run ID `wf_07b9c977-79b`(같은 세션에서만 재개 가능, 새 세션이면 남은 3건만 새로 돌린다).

### 자료 위치 (이 PC에만 있음, git 제외)
`_local/understand/` 01 통화 · 02 화면 · 03 데이터/출시 · 04 iOS, `verdicts.txt`, `workflow-results.json`, `strings/`(7개 언어 JSON) · `_local/shots/` · `_local/tools/ui.py`

### 이전할 때 깨지면 안 되는 것
- `com.ejectbutton.MainActivity`, `com.ejectbutton.launcher.{Calculator,Memo,Weather,Clock}` 이름. 바뀌면 위장 중인 사용자의 진짜 아이콘이 드러날 수 있다.
- SharedPreferences `eject_prefs` 를 그대로 읽을 것. applicationId·업로드 키 유지.
- `release-aab.yml` 파일을 유지할 것. versionCode 가 이 워크플로의 실행 번호로 정해진다(다음 1093).

### Simon 결정이 필요한 것
기존 결정과 부딪히는 단순화 제안: 하단 탭 제거 · 상단 위장 버튼을 설정으로 이동 · 통화 직후 전면 광고 제거 ·
알림/배터리 권한이 통화를 막지 않게 변경. 근거는 `_local/understand/02-app-ui.md` 3.3, 9, 10절.

---

## 2026-09-04 / R8 난독화 23% → 73.76% 해결 + 측정 도구·HANDOFF 신설

### 어디까지 왔나

- **main HEAD**: `18f4c2a` (2026-09-04 03:40 KST)
- **이번 세션 머지된 PR**
  - **#23** `perf(r8): drop blanket -keep rules so R8 can obfuscate and shrink` → `258ecde`
  - **#24** `docs(handoff): add the living HANDOFF record the workflow assumes` → `9af92f7`
  - **#25** `chore(scripts): add MeasureObfuscation so the R8 ratio is reproducible` → `18f4c2a`
- **테스트 상태**: `build-debug` CI 3건 전부 SUCCESS. 로컬 `:app:testReleaseUnitTest` 통과,
  `lintRelease` 0 errors / 72 warnings.
- **working tree**: clean (0 files), origin/main 과 동기.

**릴리스 현황**

| 버전 | 상태 |
|---|---|
| **1091 (1.7.4)** | 프로덕션 **라이브** · 177개국 · 설치 10회 · targetSdk 36 |
| **1092 (1.7.5)** | 09-04 01:09 KST **검토 제출**, 검토 중. 관리형 게시 꺼짐 → 통과 시 **자동 게시**.<br>산출물 `release-build-92`, SHA-256 `a01929a5…c82a9f` |
| **1093 (1.7.6)** | **아직 빌드 안 함.** 난독화 수정분이 여기 실린다 |

**난독화 건 (REQ-260904-01) — 코드 측 완료, 검증 절반 남음**

`proguard-rules.pro` 의 blanket `-keep` 3줄이 원인이었다. 프로덕션 1091 AAB 의
`proguard.map` 을 전수 분석해 kept 클래스 22,973개를 규칙별 귀속한 결과
**`androidx.compose.**` 단독 18,308개 = 전체 클래스의 63.57%**.

| 지표 | before | after |
|---|---:|---:|
| 난독화율(클래스) | 20.22% | **73.76%** |
| 클래스 수 | 28,807 | 11,027 (−61.7%) |
| release APK | 13,408,564 B | **6,861,253 B (−48.8%)** |

셋 다 라이브러리가 consumer 규칙을 자체 동봉해 **중복**이었다. 앱 코드 keep
(`com.ejectbutton.*`)과 Clarity·Billing·AdMob·Firebase·Play Core keep 은 **미변경** —
앱 코드는 전체의 0.20%라 효과 대비 위험만 산다.

### 활성 인프라

- **GitHub**: `Simon-YHKim/eject-button`. 워크플로 `release-aab.yml` · `build-debug.yml` · `pages.yml`.
- **서명**: `eject-button-release.jks` + `keystore.properties` (둘 다 gitignore). CI 는 secret 주입.
- **Firebase**: 프로젝트 `eject-button`. `app/google-services.json` 은 **로컬만 placeholder(711 B)**.
- **Play Console**: 프로덕션 트랙 활성. 인앱 상품 2종 **비활성 상태**(1092 게시 후 재활성화 예정).
- **세션 우편함**: `E:/2ndB/_sync/` — `TO-CLI.md`(콘솔→CLI) · `TO-GUI.md`(CLI→콘솔) · `history/`.
  gitignore 라 이 저장소에 안 들어온다. **세션 시작 시 `TO-CLI.md` 부터 읽고 비운다.**

### 다음 작업 큐

| # | 작업 | 크기 | 권장 |
|---|---|---|---|
| **A** | **1092 검토 결과 확인** → 게시되면 인앱 상품 2종 재활성화 (Simon 확인 후) | small | ⭐ 나머지 전부가 여기에 걸려 있다. 우리가 당길 수 없고 Google 이 메일로 알린다 |
| **B** | **1093 / 1.7.6** dispatch → Simon 이 AAB 업로드 → **난독화 카드 소멸 실측** | medium | A 직후. 이게 REQ-260904-01 의 **진짜 완료조건**. 업로드 전 `MeasureObfuscation` 으로 25% 충족 선판정할 것 |
| **C** | **REQ-260904-03** — Play 권장 조치 3건 콘솔 상세 문구 확보 (GUI 세션 몫) | small | 문구 오면 착수. 지금은 근거가 없어 손대면 안 된다 |
| **D** | REQ-260904-02 — ASC App Privacy 11종 코드 대조 | medium | **이 저장소 아님.** 2nd-B 세션 몫 |

**A 가 오기 전까지 이 저장소에서 할 일은 없다.**

#### C 상세 — 권장 조치 3건은 왜 착수하지 않았나

콘솔 카드 제목만 있고 상세 문구가 없어 코드로 전수 대조했는데 **셋 다 근거가 없었다.**
제목 한 줄로 추측 수정하면 16KB 오판(REQ-260902-09, GUI 가 스스로 철회)을 반복한다.

| 항목 | 실측 결과 |
|---|---|
| 화면 지원 | `aapt2 badging` → `supports-screens: small normal large xlarge` **전부** |
| 기기 제외 | 암시 기능은 `android.hardware.faketouch` 하나뿐. **telephony 제외 없음** |
| 방향 고정 | `screenOrientation`·`setRequestedOrientation`·`resizeableActivity`·`maxAspectRatio` **0건** |
| 지원 중단 디스플레이 API | `getDefaultDisplay`·`getSize`·`getRealMetrics`·`DisplayMetrics` **0건** |
| 오버레이 창 | `FakeCallOverlayService.kt:289` — 가로/세로 **`MATCH_PARENT`**, 고정 픽셀 아님 |
| 비트맵 | 앱 코드에 `BitmapFactory`/`decodeResource` **0건**. 최대 리소스 48 KB, 밀도 버킷 정상 |
| lint | `:app:lintRelease` **0 errors / 72 warnings**, 대화면 관련 지적 **0건** |

⚠ **틀린 가설 1개 기록** — `READ_PHONE_STATE` 가 `android.hardware.telephony` 필수를 암시해
태블릿을 배포에서 뺀 것이라 의심했으나 `aapt2` 로 확인하니 **아니었다**. 현대 aapt2 는
그 권한으로 telephony 를 암시하지 않는다. 같은 길로 다시 가지 말 것.

### 미해결 질문

- **Q-260904-01** — Play 의 "난독화 비율" 산식. 콘솔 표기 **23%** vs 우리 측정 **20.23%**
  (같은 1091 번들, 클래스 기준). Play 는 산식을 공개하지 않아 2.8%p 차이를 재현하지 못했다.
  **막히는 것**: 73.76% 가 Play 기준을 넘는지 **업로드 전에는 확정 불가**.
  다만 기준 25% 의 약 3배라 산식이 달라도 넘을 여유는 크다.
  → **B 작업(1093 업로드) 후 카드 소멸 여부로 자동 해소된다. 별도 조사 불필요.**

### 적용 중인 정책 (영구)

1. **`release-aab.yml` dispatch 는 Simon 지시가 있을 때만.** 1092 검토 중에는 금지 —
   검증된 산출물을 갈아엎지 않기 위함. (2026-09-04 Simon 명시)
2. **main 직접 push 금지. 반드시 PR 경유.**
3. **AAB 업로드·Play 게시는 Simon 손.** CLI 는 빌드까지만.
4. **추측으로 고치지 않는다.** 콘솔 카드 제목만 있고 상세가 없으면 상세를 먼저 요청한다.
5. **후속 빌드 번호는 1093 / 1.7.6** 으로 사전 합의됨.

### 핵심 파일 위치

```
app/proguard-rules.pro                  R8 keep 규칙. blanket keep 금지 — 난독화율 직결
app/build.gradle.kts                    minify/서명/SDK. isMinifyEnabled = true
.github/workflows/release-aab.yml:125   versionCode = 1000 + GITHUB_RUN_NUMBER
scripts/MeasureObfuscation.java         난독화율 측정 + 게이트 (AAB/mapping.txt 둘 다)
scripts/CheckAndroidBillingVersion.java 바이너리에서 billing/version 검증 (CI 에서 호출)
CHANGELOG.md                            v1.7.6 후보 항목이 맨 위
E:/2ndB/_sync/TO-CLI.md                 세션 시작 시 먼저 읽고 비울 것 (repo 밖)
```

### 검증

```bash
# CI 가 실제로 돌리는 것
./gradlew :app:testDebugUnitTest --no-daemon

# 난독화 게이트 — 1093 AAB 를 올리기 전에 반드시
java scripts/MeasureObfuscation.java --self-test
java scripts/MeasureObfuscation.java --minimum-class-ratio 25 <릴리스>.aab
echo "exit=$?"   # 0 이어야 통과. 파이프로 보면 안 된다 (뒤 명령의 종료코드가 잡힌다)
```

### 다음 세션 시작하는 법

```bash
git fetch origin main && git pull origin main
cat docs/HANDOFF.md
cat E:/2ndB/_sync/TO-CLI.md    # 우편함부터. 읽었으면 history/ 로 옮기고 비운다
# A 작업(1092 검토 결과)이 왔는지부터 확인
```

---

## 알아둘 것 (반복 질문)

- **versionCode 는 지정할 수 없다.** `release-aab.yml:125` 이 `1000 + GITHUB_RUN_NUMBER` 로
  계산한다. dispatch 입력은 `version_name` **하나뿐**이다. "1091 뽑아줘" 같은 발주는
  성립하지 않는다 — 다음 실행이 몇 번인지로 결정된다.
- **`release-aab.yml` 은 main push 로 발화하지 않는다.** `v*` 태그 push 와 수동 dispatch 만.
  main 에 머지해도 릴리스 빌드가 자동으로 돌지 않는다. (이번 세션 머지 3건으로 실측 확인)
- **`build-debug.yml` 은 `claude/**` · `main` · `Eject_Button_app` push 에 발화**한다.
  PR 트리거는 없다. 그래서 CI 신호를 받으려면 브랜치 이름을 `claude/...` 로 판다.
  단, 디버그 빌드는 **R8 을 돌리지 않으므로** 난독화·shrink 검증은 로컬 release 빌드로만 가능하다.
- **로컬 `google-services.json` 은 placeholder(711 B)** 다. 로컬 release 빌드를 기기에서 돌리면
  Firebase Installations / Crashlytics settings 오류가 뜨는데 **정상**이다. 프로덕션 APK 를
  같은 기기에 깔아도 같은 로그가 나온다 (2026-09-04 대조 확인).
- **난독화 비율을 재는 법** — 새로 빌드할 필요 없다. AAB 안에
  `BUNDLE-METADATA/com.android.tools.build.obfuscation/proguard.map` 이 들어 있어
  **이미 게시된 번들도 사후 감사**할 수 있다. 도구는 `scripts/MeasureObfuscation.java`.
- **Windows Git Bash 에서 `TZ=Asia/Seoul date` 는 조용히 UTC 를 뱉는다.** zoneinfo DB 가 없어서다.
  `TZ=KST-9 date` 를 쓴다. (`_sync/README.md` 규칙 ④ 보충에도 같은 내용)

---

## 세션 로그

### 2026-09-04 · Claude Code · 난독화 23% 해결 (REQ-260904-01)
- 진단: 프로덕션 1091 AAB 의 `proguard.map` 전수 분석(SHA-256 릴리스 API digest 대조).
  kept 클래스 22,973개를 `-keep` 규칙별 귀속 → **`androidx.compose.**` 단독 18,308개(63.57%)**.
- 조치: blanket keep 3줄 제거(compose / kotlin / coroutines). 라이브러리가 consumer 규칙을
  자체 동봉해 중복이었음. 앱 코드·Clarity·Billing·AdMob·Firebase·Play Core keep 은 **미변경**.
- 결과(로컬 A/B, 동일 툴체인): 난독화 **20.22% → 73.76%** · 클래스 28,807 → 11,027 ·
  **APK 13,408,564 B → 6,861,253 B (−48.8%)**.
- 검증: 유닛테스트·lintVital·CI 통과. 에뮬레이터(API 36) 실행하여 온보딩 렌더 →
  오버레이 권한 인텐트까지 정상, R8 계열 예외 **0건**. 프로덕션 1091 APK 를 같은
  에뮬레이터에 깔아 대조군으로 삼아 잔여 로그가 환경 문제임을 확인.
- 산출: PR #23 → `258ecde` · PR #24(HANDOFF 신설) → `9af92f7` ·
  PR #25(`MeasureObfuscation.java`) → `18f4c2a`.
  Java 구현과 세션 중 쓴 Python 구현이 **같은 수치**를 냈다(20.23% / 73.76%, 패키지 귀속까지 일치).
- 부수: 이 세션 시작 시 받은 발주(patch `git am` → PR → 머지 → 1.7.4 dispatch)는
  **08-31 에 이미 전량 집행된 건**이라 재실행하지 않았다. 재실행했다면 1091 이 아니라
  1093 이 나오고 1.7.4 버전명이 중복됐을 것이다.

### 2026-08-31 · v1.7.5 (1092)
`restoreGeneration` 분리 + `isBillingReady` 복구. PR #20 → release-aab #92 성공.

### 2026-08-31 · v1.7.4 (1091)
targetSdk 36 상향(Play 정책 경고 해소). PR #19 → release-aab #91 성공 → 프로덕션 게시.

### 2026-08-29 · v1.7.3
Play Billing 9.1.0 이전. PR #18.

> 그 이전 이력은 `CHANGELOG.md` 와 `docs/handoffs/HANDOFF_v*.md`(v1.5.0 까지) 참조.
