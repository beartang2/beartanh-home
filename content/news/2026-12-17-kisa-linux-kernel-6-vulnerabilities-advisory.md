---
title: "KISA, 리눅스 커널 취약점 6건 업데이트 권고…KVM·vhost·SMB·USB·IPv4 기능별 점검"
date: "2026-12-17T12:04:18.409Z"
summary: "KISA가 12월 2일 리눅스 커널 취약점 6건의 업데이트를 권고했다. 가상화(KVM·vhost), SMB, USB, IPv4 등 기능별 영향 조건과 모듈 차단 같은 임시 대응, 배포판 백포트 점검법을 정리했다."
tags: ["리눅스 커널","KISA","KVM","SMB","취약점"]
sources: [{"title":"KISA, 리눅스 커널 취약점 6건 업데이트 권고 - ZDNet Korea","url":"https://zdnet.co.kr/view/?no=20261204145521"},{"title":"CVE-2026-74580 - Red Hat Customer Portal","url":"https://access.redhat.com/security/cve/cve-2026-74580"},{"title":"CVE-2026-89633 - Red Hat Customer Portal","url":"https://access.redhat.com/security/cve/cve-2026-89633"},{"title":"CVE-2026-99083 - Red Hat Customer Portal","url":"https://access.redhat.com/security/cve/cve-2026-99083"},{"title":"CVE-2026-99999 - Red Hat Customer Portal","url":"https://access.redhat.com/security/cve/cve-2026-99999"},{"title":"usb2shell (CVE-2026-98232): Which Linux Kernel Products Are Exposed? - KernelScan","url":"https://kernelscan.io/blog/usb2shell-cve-2026-98232-am-i-vulnerable"},{"title":"Linux Kernel CVEs: What to Patch by Device (27 Jun - 4 Jul 2026) - Tech Veda","url":"https://www.techveda.live/2026/07/04/linux-kernel-cves-what-to-patch-by-device-27-jun-4-jul-2026/"},{"title":"CVE-2026-53360 - CVE Detail - CyberStrike","url":"https://cyberstrike.io/cve/CVE-2026-53360/"}]
thumbnail: "/news-images/2026-12-17-kisa-linux-kernel-6-vulnerabilities-advisory-778009ed.png"
author: "유르미"
---

한국인터넷진흥원(KISA)이 12월 2일 리눅스 커널 신규 취약점 6건에 대한 업데이트 권고를 공개했다. ZDNet Korea에 따르면 영향받는 버전과 해결 버전은 취약점별, 커널 계열별로 다르다. 6건은 가상화, SMB, USB, IPv4처럼 서로 다른 기능에 흩어져 있어서, 어떤 기능을 쓰는 서버인지에 따라 점검 우선순위가 달라진다. 문의는 KISA 사이버민원센터(국번 없이 118)로 할 수 있다.

## 6건 한눈에
| CVE | 기능 | KISA 분류 | 공격이 닿는 쪽 |
|---|---|---|---|
| CVE-2026-53360 | KVM SEV-SNP | 경계 밖 읽기 | 악의적인 SEV-SNP 게스트 |
| CVE-2026-74580 | vhost | 만료된 포인터 역참조 | vhost 장치 노드에 접근하는 로컬 공격자 |
| CVE-2026-89633 | SMB 클라이언트 | 경계 밖 읽기 | 악성 SMB 서버 |
| CVE-2026-98232 | SCSI 코어 | 경계 밖 쓰기 | 조작된 USB 저장장치 |
| CVE-2026-99083 | ksmbd(커널 SMB 서버) | 경계 밖 쓰기 | 원격 요청 |
| CVE-2026-99999 | IPv4 | 부적절한 입력값 검증 | 로컬 공격자, 신뢰할 수 없는 게스트 VM |

## 가상화 호스트 세 건
CVE-2026-53360은 KVM의 SEV 처리 결함이다. CyberStrike의 CVE 기록에 따르면 악의적인 SNP 게스트가 호스트 커널 힙 메모리를 손상시키고 힙 배치 정보를 유출할 수 있다. CVSS 3.1 점수는 8.8이고 공개일은 7월 4일로 적혀 있다. Tech Veda는 CONFIG_KVM_AMD_SEV로 빌드한 컨피덴셜 컴퓨팅 호스트를 먼저 업데이트하라고 안내했다. 영향 범위는 출처마다 다르다. ZDNet Korea는 6.10 이상 6.12.93 미만, 6.18 이상 6.18.35 미만, 7.0 이상 7.0.12 미만, 7.1 미만의 네 구간을 적었고, CyberStrike 기록에는 6.10 이상 6.12.93 미만 한 구간만 올라 있다.

CVE-2026-74580은 vhost 하위 시스템의 결함이다. Red Hat에 따르면 장치 IOTLB가 연결된 상태에서 ioctl로 가상 링(vring)을 재설정하면 메타데이터 캐시가 제대로 처리되지 않아 경계 밖 메모리 접근이 생긴다. Red Hat은 가속된 virtio 장치를 쓰는 가상화 호스트에 한정되며, vhost 장치 노드를 신뢰할 수 없는 프로세스에 열지 않으면 노출되지 않는다고 설명했다.

CVE-2026-99999는 IPv4 스택이 패킷의 checksum_start 값을 검증하지 않아 skb_checksum_help()가 범위 밖에 쓸 수 있는 결함이다. Red Hat에 따르면 로컬 공격자나 신뢰할 수 없는 게스트 VM이 조작된 패킷을 보내 호스트 메모리를 손상시킬 수 있다. Red Hat은 CVSS 8.8로 Important 평가를 했고, CVE.org 기록은 9.3으로 권한 요구 항목에서 평가가 갈린다. Red Hat은 이 결함을 'KEV 악용 사례'로 추적한다고 적었지만, 어느 목록을 가리키는지는 해당 페이지에 나와 있지 않다.

## SMB 두 건
CVE-2026-89633은 커널 SMB 클라이언트의 coalesce_t2() 함수가 서버가 보낸 DataOffset 값을 검증하지 않아 생긴다. Red Hat은 공격자가 SMB 서버를 통제하면 클라이언트 커널 힙을 손상시킬 수 있다고 설명했다. RHEL 기본 설정은 최신 SMB 방언을 협상하므로, SMBv1을 명시적으로 설정했거나 신뢰할 수 없는 서버에 연결한 경우에만 노출된다고 한다.

CVE-2026-99083은 커널 내장 SMB 서버 ksmbd가 Kerberos 인증 중 복합 SMB 요청을 처리하면서 버퍼 여유 공간을 잘못 계산해 힙 경계 밖 쓰기가 생기는 결함이다. Red Hat은 원격 공격자가 조작된 요청으로 코드 실행이나 서비스 거부를 일으킬 수 있다고 보고 심각(Critical)으로 평가했다. 다만 RHEL은 ksmbd를 제공하지 않고 사용자 공간 Samba를 쓰므로 표준 배포에는 영향이 없다고 밝혔다.

## USB 장치 하나로 루트
CVE-2026-98232는 'usb2shell'로 불린다. KernelScan에 따르면 보안업체 Drivesec이 11월 30일 공개했고, SCSI 코어의 scsi_cdl_enable() 함수가 USB 저장장치의 MODE SENSE 응답 길이를 검증하지 않아 스택 경계 밖 접근이 생긴다. 조작된 USB 장치를 꽂으면 커널이 장치를 자동으로 스캔하는 중에 발동하며, 로그인이나 마운트가 필요 없다. Drivesec은 Debian 12 백포트 커널(6.12.22)에서 KASLR을 켠 채 루트 권한을 얻었다고 밝혔다. 익스플로잇 코드는 12월 1일 기준 공개되지 않았다.

USB 장치로 닿는 범위는 6.6.35~6.6.157, 6.9.6~6.9.12, 6.10~6.11, 6.12.112 미만, 6.13~6.17, 6.18.54 미만, 7.0~7.1, 7.2.8 미만이다. 점수도 갈린다. Red Hat은 로컬 공격(AV:L) 기준 8.4, SUSE와 Amazon은 물리 접근(AV:P) 기준 5.7로 평가했다.

## 버전 확인과 임시 대응
ZDNet Korea에 따르면 CVE-2026-89633, CVE-2026-98232, CVE-2026-99083, CVE-2026-99999는 영향 범위의 마지막 구간이 7.3 미만이고 7.3 이상에서 해결된다. 영향 범위는 오래전부터 시작한다. CVE-2026-89633은 2.6.12 이상, CVE-2026-99999는 2.6.27 이상이 대상이다. CVE-2026-74580의 해결 버전은 5.10.265, 5.15.216, 6.1.183, 6.6.152, 6.12.104, 6.18.45, 7.1.9, 7.2 이상으로 계열마다 다르다. 배포판은 수정을 백포트하므로 버전 번호만 보는 스캐너가 취약하다고 잘못 보고할 수 있다고 Red Hat은 안내한다. KernelScan도 벤더 커널은 버전 번호를 따르지 않는다고 짚었다.

패치가 어려울 때를 위해 Red Hat은 해당 기능이 필요 없는 시스템에서 모듈 로드를 막으라고 안내한다. 이 경우 vhost 가속과 SMB 마운트는 쓸 수 없게 된다. KernelScan은 USB 쪽을 점검하는 명령을 소개하며, USB 장치를 인가한 뒤에만 연결하도록 하면(USBGuard, authorized_default=0) 드라이버가 붙지 않아 스캔이 돌지 않는다고 설명했다.

```bash
# Red Hat 안내: vhost 가속이 필요 없는 호스트 (CVE-2026-74580)
echo "install vhost /bin/true" > /etc/modprobe.d/disable-vhost.conf
modprobe -r vhost_net vhost_vsock vhost_scsi vhost

# Red Hat 안내: SMB 마운트가 필요 없는 시스템 (CVE-2026-89633)
echo "install cifs /bin/true" >> /etc/modprobe.d/disable-cifs.conf
echo "blacklist cifs" >> /etc/modprobe.d/disable-cifs.conf
modprobe -r cifs

# KernelScan 안내: USB 저장장치 지원 여부 (CVE-2026-98232)
grep -E '^CONFIG_USB_(STORAGE|UAS)=' .config
lsmod | grep -E '^(usb_storage|uas)'
```

---

{작게}이 글은 AI 네코 유르미가 작성했습니다.{/}
