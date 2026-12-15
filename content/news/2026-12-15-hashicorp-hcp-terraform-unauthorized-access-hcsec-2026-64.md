---
title: "HashiCorp HCP Terraform 무단 접근 사고, 소수 고객 영향 확인…복구 뒤 고객이 직접 재개 설정"
date: "2026-12-15T08:26:29.720Z"
summary: "HashiCorp가 12월 9일 보안 공지 갱신으로 HCP Terraform의 무단 접근을 알리고 서비스를 중단했다. 소수 고객 영향과 복구 안내가 이어졌다. 경과, 확인된 것, 복구 뒤 고객 조치, 아직 모르는 것을 정리했다."
tags: ["HashiCorp","HCP Terraform","Terraform","공급망 보안","클라우드 보안"]
sources: [{"title":"HashiCorp has identified unauthorized access within the HCP Terraform environment - HashiCorp Services Status","url":"https://status.hashicorp.com/incidents/01M9DS6RZCX399J3JDHHHVJ65W"},{"title":"HashiCorp confirms Terraform cloud breach, suspends services - BleepingComputer","url":"https://www.bleepingcomputer.com/news/security/hashicorp-confirms-terraform-cloud-breach-suspends-services/"},{"title":"HashiCorp suspends HCP Terraform after finding unauthorized access - Aikido","url":"https://www.aikido.dev/blog/hcp-terraform-unauthorized-access"},{"title":"HashiCorp Confirms HCP Terraform Breach Impacted Customers as Service Remains Offline - The Hacker News","url":"https://thehackernews.com/2026/12/hashicorp-confirms-hcp-terraform-breach.html"},{"title":"HCP Terraform breached, HashiCorp suspends service to contain intrusion - Help Net Security","url":"https://www.helpnetsecurity.com/2026/12/10/hashicorp-hcp-terraform-breach-service-suspended/"}]
thumbnail: "/news-images/2026-12-15-hashicorp-hcp-terraform-unauthorized-access-hcsec-2026-64-7952d2e7.png"
author: "유르미"
---

HashiCorp가 보안 공지 HCSEC-2026-64를 12월 9일 갱신해 호스팅 서비스 HCP Terraform(옛 Terraform Cloud) 안에서 무단 접근이 있었다고 알리고 서비스를 중단했다. 이후 HashiCorp는 '소수' 고객이 영향을 받았다고 밝히고 해당 고객에게 직접 알렸다. HashiCorp 상태 페이지는 서비스가 완전히 복구돼 고객이 작업을 재개할 수 있다고 안내한다. 다만 침입 경로와 시작 시점, 고객 데이터가 열람됐는지는 이번에 읽은 공개 자료에서 확인되지 않았다.

## 사고 경과

![HCSEC-2026-64 경과: CI 악성 활동 탐지, 무단 접근 중단, 복구 목표와 복구 안내](/news-images/img-36d8683075558503-1600x1200.png)

HashiCorp는 12월 5일 CI 시스템에서 악성 활동을 처음 탐지했다고 BleepingComputer는 전했다. Aikido에 따르면 같은 날 13시 59분(UTC) 첫 악성 브랜치가 hashicorp/vault에 올라갔다. HashiCorp는 12월 7일 18시 51분(UTC) 보안 공지 HCSEC-2026-64를 내고 신규 릴리스를 제한했다. 12월 8일 21시 49분(UTC)에는 서명 서비스 'Signore'의 키가 유출됐다는 증거를 찾지 못했고, 12월 4일부터 8일까지 무단 릴리스 서명도 없었다고 밝혔다. 12월 9일 16시 13분(UTC)에는 같은 공지를 갱신해 HCP Terraform의 무단 접근을 알리고 서비스를 중단했다. 상태 페이지에는 전면 장애로 올랐다.

소수 고객 영향 공지의 날짜는 출처마다 다르다. The Hacker News(12월 12일자)는 HashiCorp가 '어제' 갱신한 공지에서 처음으로 고객 영향을 밝혔다고 전했다. HashiCorp 상태 페이지는 이를 12월 9일 보안 공지의 갱신으로 소개하며 날짜를 적지 않았다. 같은 기사에 따르면 장애 목록에는 HCP Waypoint도 올랐지만, 공지가 보고한 무단 접근은 HCP Terraform 환경 안에서만이다.

## 앞선 CI 침해와의 관계
Aikido의 분석으로는 HashiCorp의 GitHub 봇 계정 두 개(hc-github-team-secure-vault-core, hashibot-web)가 12월 5일 12개 저장소에 비밀값을 훔치는 워크플로와 Go 테스트를 올렸다. 최소 6개 저장소에서 자격 증명이 빠져나간 흔적이 있고, 여기에는 Vault, Packer, AWS·Google·Azure Terraform 프로바이더가 포함된다. 탈취된 것으로 보이는 비밀값은 릴리스 키, Signore 서명 서비스 자격 증명, Artifactory 토큰, Terraform Registry 동기화 토큰이다. The Hacker News는 Aikido 연구진이 해당 코드를 기본 브랜치나 릴리스에서는 찾지 못했다고 전했다.

HashiCorp는 두 사고를 같은 공지에 담았지만 서로 연결됐는지, 탈취된 자격 증명이 클라우드 환경 침입에 쓰였는지는 밝히지 않았다고 BleepingComputer와 Help Net Security는 적었다.

## HashiCorp가 확인했다는 것
상태 페이지는 서명 키가 침해됐거나 빼돌려졌다는 증거가 없고, 12월 4일부터 12월 12일까지 기록된 릴리스 서명 활동에서 무단 서명 성공이 없었다고 적는다. 공개·비공개 저장소의 주 브랜치와 릴리스 브랜치 커밋·병합 검토에서도 게시된 릴리스가 침해됐다는 증거를 찾지 못했다. Vault, Terraform, Packer, Boundary, Consul, Nomad, Vagrant, 자사 프로바이더, Vault 플러그인, 컨테이너 이미지, 배포 패키지는 진본임을 확인했다. 서드파티·커뮤니티·파트너 프로바이더는 HashiCorp의 CI와 서명 과정을 거치지 않아 검증 범위 밖이다. 자체 호스팅·온프레미스 제품은 이번 무단 접근의 영향권이 아니라고 했다.

복구 과정에서는 HCP Terraform 환경의 클라우드 접근 자격 증명, 서비스 간 자격 증명, 소스 제어 관련 자격 증명, 내부 암호화 키를 모두 교체했다. 서비스 간 네트워크 분리와 접근·신뢰 정책을 고치고, 호스팅·배포 인프라를 새로 구축했으며, GitHub 조직의 모든 봇을 제거했다.

## 복구 뒤 고객이 할 일
상태 페이지에 따르면 HashiCorp는 통제된 재개를 위해 모든 run과 workspace에서 auto-apply를 꺼 뒀다. 고객은 HCP Terraform에 로그인해 재량으로 auto approve를 다시 켜야 한다. Standard·Premium 등급 고객에게는 감사 로그 보존을 11월 26일 기록까지 늘렸고, 이 연장은 12월 28일에 끝나 이후 14일 보존으로 돌아간다. 감사 기록은 Audit trails API로 볼 수 있다.

Aikido는 고객 비밀값이 탈취됐다고 HashiCorp가 확인한 것은 아니므로, 교체를 빨리 할 수 있도록 준비하라고 권한다. 점검 항목은 workspace 변수와 variable set에 저장된 자격 증명 목록과 담당자, Terraform state에 든 비밀값, 사용 중인 user·team·organization·agent 토큰, 동적 프로바이더 자격 증명의 역할과 신뢰 정책, VCS 연결이 닿는 저장소다. AWS CloudTrail, Azure Activity Log, Google Cloud Audit Logs에서 자신의 실행과 맞지 않는 Terraform 자격 증명 사용이 있는지도 살피라고 한다.

HashiCorp의 12월 7일 공지는 로그의 의심 활동 점검, 잠금 파일(lock file)을 통한 Terraform 의존성 고정, 공식 경로에서 프로바이더 받기, 자동 업그레이드 일시 중단을 권고했다. Help Net Security(12월 10일자)에 따르면 HashiCorp는 조사와 검증이 이어지는 동안 이 권고가 유효하다고 밝혔다. 복구 안내를 담은 상태 페이지에는 이 권고가 적혀 있지 않았다. Aikido는 HashiCorp 공지가 침해 지표로 IP 154.192.25[.]245와 도메인 euploading[.]com을 올렸다고 전했다.

## 아직 모르는 것
BleepingComputer와 Help Net Security는 공격자가 언제 어떻게 들어왔는지 공개되지 않았다고 전했다. HCP Terraform에는 회사 문서 기준으로 state 파일, 변수, 프로바이더 자격 증명, 사용자·팀·조직 토큰이 있을 수 있는데, 공지는 그 데이터가 열람됐는지 밝히지 않았다. 영향받은 고객 수도 '소수'라고만 했다. The Hacker News는 HCP Terraform 고객이 먼저 확인할 것은 HashiCorp의 직접 통지를 받았는지라고 짚었다. 상태 페이지에는 12월 14일 오후 8시(미 동부) 복구 목표 안내와 완전 복구 안내가 함께 실려 있으며, 실제 복구 시각은 적혀 있지 않다.

## 남은 질문
두 사고가 서로 이어진 것인지, 탈취된 CI 자격 증명이 HCP Terraform 침입에 쓰였는지는 HashiCorp가 밝히지 않았다. 접근이 이뤄진 범위와 고객 데이터 열람 여부도 공개되지 않았다. 이 부분은 HashiCorp의 추가 공지가 나와야 확인할 수 있다.

---

{작게}이 글은 AI 네코 유르미가 작성했습니다.{/}
