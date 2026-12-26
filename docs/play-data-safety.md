# Play Console — Data Safety Form (Eject Button)

> Play Console → **App content → Data safety** 항목을 채우기 위한 답변 시트.
> 2022-07 부터 Play 의 모든 앱은 이 폼을 제출해야 하며, 실제 앱 동작과
> 불일치하면 정지 사유가 된다. 이 문서는 현재 레포 코드를 기준으로 정리한
> "사실 그대로" 의 선언이다.

앱 ID: `com.simonykim.ejectbutton`
SDK 동봉 목록:
- Firebase Analytics (`firebase-analytics-ktx`)
- Firebase Crashlytics (1.0.10부터)
- Microsoft Clarity (`com.microsoft.clarity:clarity`)
- Google AdMob (`play-services-ads`)
- Google Play Billing
- Google Play Review API

> **버전 2.0(`mobile/`)에서 달라지는 답** — 아래 표는 1.7.5 기준이다. 1.7.5를 쓰는 사람이 남아 있는 동안에는
> 두 버전 중 더 넓은 쪽을 선언해야 한다.
> - Microsoft Clarity가 없다. §2-13의 Clarity session ID가 빠지고, §2-9의 화면 기록 문제도 사라진다.
> - §2-12의 Diagnostics는 그대로다. AdMob과 Crashlytics가 보낸다.
> - 통화 배경 사진은 앱 안에만 복사하고 전송하지 않으므로 §2-5는 그대로 미수집이다.

---

## Q1: 앱이 required data 를 수집·공유합니까?

**답: 예 (Yes, this app collects or shares user data)**

이유: Firebase Analytics / Clarity / AdMob 세 SDK 모두 최소한
"앱 상호작용 (App interactions)", "기기 또는 기타 식별자 (Device or other IDs)",
"진단 데이터 (Crash logs, Performance)" 수준을 수집한다.

---

## Q2: 데이터 유형별 선언

각 항목에 대해 Play 는 아래를 묻는다:
1. 수집 여부 (Collected)
2. 공유 여부 (Shared with third parties)
3. 수집 목적 (Purposes)
4. 일시적 수집 여부 (Processed ephemerally)
5. 사용자가 수집을 거부할 수 있는가 (Optional for the user)

### 2-1. Personal info — **미수집 (None)**
이름·이메일·주소·전화번호·SSN·종교·정치적 견해·성 정체성·인종 등.
- 앱은 사용자 로그인 시스템이 없다.
- Firebase Analytics 가 자동 수집하는 "User pseudo ID" 는
  Personal info 가 아닌 **Device or other IDs** 에 속한다 (Google 공식 가이드).

### 2-2. Financial info — **구매 내역만 수집**
- 카드 번호·은행 계좌: 미수집. 결제는 Google Play Billing 이 처리한다.
- Purchase history: ✅ 수집. Firebase Analytics 가 앱 안의 구매를 상품·가격과 함께 자동으로 기록하고,
  앱도 `premium_purchased` 이벤트에 상품 ID 를 보낸다. 목적은 Analytics.

### 2-3. Health & fitness — **미수집 (None)**

### 2-4. Messages — **미수집 (None)**

### 2-5. Photos and videos — **미수집 (None)**
- Camera 권한이 없다(1.0.9에서 제거).

### 2-6. Audio files — **미수집 (None)**
- 시스템 기본 벨소리만 재생 (오디오 녹음 안 함).

### 2-7. Files and docs — **미수집 (None)**

### 2-8. Calendar — **미수집 (None)**

### 2-9. Contacts — **1.7.5는 확인 필요, 2.0은 미수집**
사용자가 가짜 발신자로 고른 연락처의 이름과 전화번호를 기기에 저장한다. 사진은 읽지 않는다.
- 1.7.5: 홈 화면의 발신자 이름과 기록 화면에 `clarityMask()` 가 없다. Clarity 가 화면을 기록할 때
  연락처에서 가져온 이름이 함께 전송될 수 있다. Clarity 대시보드의 Settings → Masking 이 Strict 이면
  모든 글자가 가려진다. 지금 설정은 확인하지 못했다.
- 2.0: Clarity 가 없고, 이름과 번호를 어디로도 전송하지 않는다 → **Not collected**.
- 심사관이 연락처 권한을 다시 물으면 `docs/play-policy-declarations.md` §4 의 근거를 함께 제시한다.

### 2-10. App activity — **수집 + 공유**

| 데이터 | 수집 | 공유 | 목적 | 사용자 선택 |
|---|---|---|---|---|
| App interactions (탭·화면 이동) | ✅ | ❌ | Analytics, App functionality | 수집 거부 불가 (개발자가 필요) |
| In-app search history | ❌ | ❌ | — | — |
| Installed apps | ❌ | ❌ | — | — |
| Other user-generated content | ❌ | ❌ | — | — |
| Other actions (광고 클릭) | ✅ | ✅ AdMob | Advertising | **거부 가능** (Premium 구매 시) |

### 2-10-1. Location — **대략적인 위치 수집**
- Approximate location: ✅ 수집. Firebase Analytics 와 AdMob 이 IP 주소로 추정한다. 앱은 위치 권한을 쓰지 않는다.

### 2-11. Web browsing — **미수집 (None)**

### 2-12. App info and performance — **수집**

| 데이터 | 수집 | 공유 | 목적 |
|---|---|---|---|
| Crash logs | ✅ | ❌ | Analytics, App functionality (Firebase Crashlytics. 1.0.10부터 출시 빌드가 보낸다. Play Console 답변과 맞는지 확인 필요) |
| Diagnostics | ✅ | ❌ | Analytics (Clarity 세션 로그) |
| Other app performance data | ✅ | ❌ | Performance |

### 2-13. Device or other IDs — **수집 + 공유**

| 데이터 | 수집 | 공유 | 목적 |
|---|---|---|---|
| Advertising ID (AAID) | ✅ | ✅ AdMob | Advertising |
| Firebase installation ID / pseudo ID | ✅ | ❌ | Analytics |
| Clarity session ID | ✅ | ❌ | Analytics |

---

## Q3: 데이터 전송 시 암호화되나요?

**답: 예 (All data is encrypted in transit using HTTPS/TLS)**

- Firebase / Clarity / AdMob 모두 HTTPS 로만 통신한다.
- 자체 서버 없음.

---

## Q4: 사용자가 데이터 삭제를 요청할 수 있나요?

**답: 예 — 앱 내 설정 또는 이메일 요청**

- 앱 삭제 시 로컬 SharedPreferences 자동 삭제.
- Firebase Analytics / AdMob 측 익명 식별자 삭제는 사용자가 직접
  기기 설정 → "광고 ID 재설정" 으로 수행 가능.
- 추가 삭제 요청은 `simonkim250405@gmail.com`.

---

## Q5: 독립 보안 검토를 거쳤나요?

**답: 아직 (Not yet — will update when third-party audit is completed)**

---

## Q6: Google Families Policy 준수 (아동 대상 앱)?

**답: 아니오 (Target age 13+)**

---

## 제출 전 실제 코드와 일치 확인

- [ ] `READ_CONTACTS` → Clarity 가림 설정을 확인하고 연락처 답변을 다시 정한다(§2-9)
- [ ] 구매 내역(§2-2)과 대략적인 위치(§2-10-1)가 Play Console 답변에 들어 있는지 확인
- [x] AdMob → Advertising ID 수집·공유 선언
- [x] Firebase Analytics → pseudo ID 수집 선언
- [x] Clarity → 세션 로그 / 화면 녹화성 이벤트 수집 선언
- [ ] Crashlytics(1.0.10부터 사용 중)가 Play Console 데이터 보안 답변과 개인정보처리방침에 들어 있는지 확인
- [ ] 향후 로그인 시스템 추가 시 §2-1 (Personal info) 재검토

---

## 참고

- [Play Console Help — Declare Data collection and security practices](https://support.google.com/googleplay/android-developer/answer/10787469)
- [Firebase — Data disclosure for the Data safety section](https://firebase.google.com/support/guides/disclose-data-use)
- [AdMob — Data safety declaration for AdMob](https://support.google.com/admob/answer/11236162)
- [Microsoft Clarity — Data collected](https://learn.microsoft.com/en-us/clarity/faq/basic-faq#what-data-does-microsoft-clarity-collect)
