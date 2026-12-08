# Honeycomb Words 2.0.2 Public Beta

[게임 시작 · Play Honeycomb Words](https://dryangban.github.io/honeycomb-words/)

Honeycomb Words는 120초 동안 벌집 모양의 알파벳을 이어 영어 단어를 만드는 웹 퍼즐입니다. 이웃한 블록 3개 이상을 마우스나 손가락으로 잇고 놓으세요. 방금 지나온 블록으로 돌아가면 선택을 되돌릴 수 있습니다. 맞힌 단어에 사용한 블록은 새 글자로 채워집니다. 점수는 3자 10점, 4자 25점, 5자 50점이며 이후 글자당 30점입니다.

Link neighboring tiles to make English words of at least three letters. Release to submit a word and score as many points as you can in two minutes.

## 화면 언어와 랭킹

첫 방문 시 한국어 브라우저는 한국어로 표시하고 그 외에는 영어로 표시합니다. 상단 **KO / EN**으로 언제든지 바꿀 수 있으며 선택은 브라우저에 저장됩니다. 게임에 사용하는 단어는 두 화면 언어 모두 영어입니다.

공개 사이트에서는 온라인 랭킹 모드로 시작합니다. 서버가 단어와 점수를 확인하고 조건을 충족하면 닉네임과 점수를 등록할 수 있습니다. 일간·주간 랭킹은 한국 시간 기준입니다. 시작 화면에서 **로컬로 플레이 / Play offline**을 선택하면 브라우저에 저장되는 연습 모드를 이용할 수 있습니다.

2.0.2부터 오늘·이번 주·전체 랭킹은 브라우저에 저장된 게스트 ID별 최고 기록을 최대 30명까지 표시합니다. 닉네임을 바꿔도 같은 게스트로 집계됩니다. 이번 버전에서 공개 랭킹을 새로 시작했습니다.

기본으로 선택된 **닉네임 기억하기 / Remember my nickname**은 성공적으로 등록한 닉네임을 다음 게임의 등록란에 채웁니다. 체크를 끄면 자동 입력용 닉네임을 지웁니다.

## 파일과 배포

이 저장소에는 정적 웹페이지, 브라우저용 코드, 영어 단어 데이터와 출처 고지, Pages 배포 워크플로가 있습니다. HTML·CSS·JavaScript를 제공하는 HTTP 서버에서 빌드 없이 실행할 수 있습니다. 기존 Windows 개발 폴더에서는 `start_game.bat`로 로컬 미리보기를 열 수 있습니다.

GitHub Pages의 배포 소스는 **GitHub Actions**입니다. `main`에서 **Publish Honeycomb Words**를 실행하면 `index.html`, `css/`, `js/`, 사전과 고지, 아이콘이 Pages에 게시됩니다. [GitHub Pages 작업 흐름 문서](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

## 영어 단어 목록

Alan Beale과 M. Leo Cooper 등이 만든 공개 도메인 ENABLE을 사용합니다. `enable1.txt`를 소문자 ASCII 영문과 3자 이상으로 정제한 결과 172,727개 항목을 제공합니다. [출처 및 라이선스](data/LICENSE.txt) · [ENABLE 배포 파일](https://github.com/dolph/dictionary/blob/master/enable1.txt)

## 변경 및 계획

[변경 이력](CHANGELOG.md)과 [개발 계획](ROADMAP.md)에서 다음 버전의 계획을 확인할 수 있습니다.
