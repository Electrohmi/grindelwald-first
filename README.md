# 피르스트의 하루

그린델발트 피르스트 (Grindelwald First)

![클리프 워크](preview.jpg)

`web/`를 정적 서버로 열면 실행됩니다: `npx serve web` (빌드 과정 없음, Three.js r186 포함)

`main`에 푸시하면 `.github/workflows/pages.yml`이 `web/`를 GitHub Pages로 배포합니다. 저장소 Settings → Pages → Source를 **GitHub Actions**로 한 번 지정해야 합니다.

- `tools/fetch_dem.py`, `fetch_vec.py`, `fetch_img.py`: swisstopo 원본 내려받기 (먼 산 Mapzen 타일과 Poly Haven 질감은 별도)
- `tools/houses.py RAW OUT`: swissBUILDINGS3D 3.0의 실제 벽·지붕 폴리곤을 `houses.json`으로 변환 (창문·발코니·장작은 벽 면에 맞춰 생성). `build.py`보다 먼저, 매번 새로 실행
- `tools/build.py RAW OUT cover|world|all|heights`: 지형, 도로, 나무, 노선을 `web/data`로 변환 (`cover` 먼저)
- `tools/terminal.py RAW OUT.glb`: 그린델발트 계곡역. swissBUILDINGS3D의 벽·지붕에 정면(간판, 창, 꽃 상자, 계단, 매표소, 깃발)과 승강장 내부를 더해 `terminal.json`으로. 정면 그림판은 게임 화면(`tools/img/terminal_panels.jpg`)
- 트로티바이크 코스는 Klusi 아래에서 Obere Gletscherstrasse → Dorfstrasse → 역 앞 경사로로 이어짐 (2022년 현장 기록 기준). `build.py`의 `ex`가 차도 구간의 추가 폭, `web/js/village.js`가 보도·횡단보도·노면 표시·대여점
- `web/js/street.js`: 역 앞 Dorfstrasse의 상점, 호텔, 주차된 차, 가로등, 돌담 (위치는 swissimage 항공사진, 건물별 색은 `houses.js`의 `LOOK`). 포장 구역은 `build.py`의 `PX`
- 곤돌라 역: `build.js`의 `cableway`가 네 역 안에서 케이블을 수평·직선으로 두고, 노선이 꺾이는 역은 반지름 9 m 곡선 레일로 잇는다. `tests/station.cjs`가 캐빈이 역 구조물이나 땅에 닿는지, 바닥 높이와 기울기를 검사(양 끝 회전 바퀴 포함). 케이블은 닫힌 고리(`ring`)라 캐빈이 두 끝 역에서 바퀴를 따라 돌고, `pace`가 역 안 속도를 정한다. 정상역에서 내려 광장까지 걷는 마무리는 `main.js`의 `alight`, 검사는 `tests/alight.cjs`
- 산악 열차 (슈벤디 → 그린델발트 2.6 km, Berner Oberland-Bahn): `rail.js`가 선로·자갈·톱니 레일·전차선·역 셋을 놓고 `train.js`가 세 량짜리 열차를 대차 위에서 굽혀 움직인다. 선형은 swissTLM3D와 연방 철도망, 높이는 swissALTI3D 0.5 m, 선로 주변 바닥은 10 cm 항공사진 (`tools/rail.py` → `data/rail.json`, `rail*.webp`). 열차는 `tools/train.py`, 그린델발트역 건물과 둘레 호텔은 `tools/gstation.py` (벽·지붕은 swissBUILDINGS3D, 외장은 사진 참고). 열차 모델은 탈 때 받는다. `tests/train.cjs`가 정차 위치, 가감속, 문, 선로를 침범한 건물·나무·땅을 검사
- 기차 안: `tools/train.py`가 좌석, 손잡이, 테이블, 천장, 칸막이 문, 선반 짐까지 모델로 만들고, `inside.js`가 천 무늬와 바닥 무늬, 다음 역 화면, 노선도, 함께 탄 사람들(`freeze()`로 굳힌 주인공 모델에 다른 옷 색)을 입힘. 다시 만들기: `python tools/train.py out.glb` → `gltfpack -i out.glb -o t.glb -kn -km` → `tools/pack.py`
- 종점에서 내리기: `arrive.js`의 `Arrival`. 문이 열리면 일어나 통로와 계단, 문, 승강장, 역 앞, 횡단보도 셋(`center.js`의 `WALK`, `CROSS`)을 지나 광장 난간까지 약 230 m를 걷고 아이거를 바라보며 끝남. `traffic.js`의 `crossing()`과 `busy()`로 차와 사람이 서로 기다림. 검사: `node tests/arrive.cjs`
- 걷는 동안의 카메라: `walls.js`가 역과 광장 둘레 건물을 25 cm 칸의 평면도(높이 1 m마다 한 비트)로 한 번 읽어 두고, `arrive.js`의 `camera()`가 걷는 사람과 카메라 사이에 벽이 오면 앞으로 당김. 기둥, 난간, 전선처럼 가는 것은 무시. 검사: `node tests/walls.cjs`
- 기차 겉모습: `tools/train.py`의 `nose`(한 장으로 이은 앞부분), `skin`(이음매, 덮개, 손잡이, 단추, 등급 표시), `boxes`(지붕 장비), `closing`(차 사이 벽). 먼지와 빗물 자국은 `models.js`의 `PAINT` 셰이더. 덮개와 지붕 장비의 세부는 추정
- Eiger+(Coop)와 광장: `center.js`. 윤곽과 높이는 swissBUILDINGS3D(`houses.json` 470, 1048), 재료와 구성은 공개된 건축 설명([architectes.ch](https://architectes.ch/fr/pdf/61930), [architekturbibliothek.ch](https://www.architekturbibliothek.ch/bauwerk/zentrumsueberbauung-3/))을 따름. 사진을 보고 맞춘 것이 아니라서 가구, 간판 위치, 진열창은 추정. `survey()`가 땅을 그리기 전에 포장 구역을 넣고 시야를 가리는 나무를 뺌
- 역에서 광장까지의 질감과 그림자: `town.js`. 이 구간에서만 아스팔트와 회벽의 잔무늬(`tools/detail.py` → `data/t_detail.webp`, 게임에 있던 Poly Haven 스캔에서 뽑음), 둘레 22 m의 또렷한 두 번째 그림자, 덜 진한 색을 씀. 가까운 그림자가 켜진 동안 넓은 그림자는 두 프레임에 한 번 그림. 셰이더는 `world.js`의 `GRAIN`, `NEARF`, `CALM`이고 다른 곳에서는 `uTown`이 0이라 건너뜀. 주소에 `?town=0`을 붙이면 예전 모습. 검사: `node tests/sharp.cjs`
- 호텔과 상점 이름은 지어낸 것(`center.js`의 `NAMES`, `street.js`). `tools/unletter.py`는 `grindelwald.json`에 새겨진 옛 이름을 원자료 없이 지움. `tools/lid.py`는 `cabin.json`의 뚫린 천장을 원자료 없이 막음. 출처와 비공식 게임 안내는 여정 메뉴 맨 아래(`index.html`)에 둠
- 승객과 보행자: `folk.js`. 서로 다른 장난감 스타일의 열 사람을 `tools/folk.py`가 주인공과 같은 조형(`hiker_shape.py`)으로 만든다. 그림 없이 점마다 색과 그늘만 가지며, 한 사람이 삼각형 5~8천 개, 앉거나 선 사람은 그리기 한 번이다. 윗옷은 색의 알파가 1이라 `dye()`가 다른 색으로 바꾼다. 호텔과 상점 앞 인도는 `center.js`의 `street()`가 도로 경계에서 건물까지 평평하게 깐다. 벤치, 화단, 자전거 거치대는 추정한 것이다.
- `node tests/corridor.cjs cart|bike`: every half metre of a course, does a building, awning, rock, sign, tree or the ground reach into the space a rider can use?
- `node tests/clock.cjs`: a browser may hand out a frame time that lies before the last one; is the camera still behind the rider?
- `node tests/late.cjs`: is every shader prepared behind the loading picture, or does a ride meet one for the first time on the way?
- `node tests/coach.cjs` / `stick.cjs`: does every step of the hands-on tutorial (`web/js/coach.js`) notice what a first visitor does; does a finger beside the joystick turn the view and not the stick?
- `node tests/fps.cjs`: is the frame rate on the screen the real one, and clear of the rest of the display?
- `web/js/revive.js`: 다른 앱을 쓰는 동안 브라우저가 그래픽 메모리를 회수하면, 화면으로 돌아왔을 때 다시 불러와 같은 자리에서 일시정지 상태로 잇는다 (`tests/revive.cjs`)
- 풀밭 색: `world.js`의 `MEADOW`(풀잎, 풀 그림, 맨땅이 같은 규칙)와 `GRADE`(초록을 조금 가라앉힘). 마른 풀과 꽃의 양은 `veg.js`의 `Grass`. 주소 끝 `?grass=0`은 더 푸르고 꽃이 적던 예전 모습
- `tools/stones.py`: 카트 길과 아스팔트의 바닥(`data/t_road.webp`, 91 KB). 게임에 있던 자갈 스캔(`t_gravel.webp`, Poly Haven)의 기울기에서 높이를 되살려 돌을 하나씩 찾고, 돌마다 다른 밝기를 줌. 빨강·초록은 기울기, 파랑은 밝기라 질감을 더 읽지 않음. 색은 `world.js`의 땅 셰이더가 정함. 주소 끝 `?ground=0`은 예전 바닥
- `tools/setts.sh`: 인도와 광장 가장자리의 화강암 포석(`data/t_setts.webp`, 54 KB). 사진이 아니라 [Matsynth](https://github.com/xirtus/Matsynth)(MPL-2.0)로 생성
- `tools/mainstreet.py`: Dorfstrasse 중심선(`STREET`과 같은 목록). `pave.py`가 중심선까지의 거리를 `pave.png` 초록 채널에 넣고, 셰이더가 끊김 없는 차도와 경계석을 그림. `tests/street.cjs`가 도로가 끊긴 곳과 차도에 놓인 물건을 검사
- `tools/vehicles.py`, `cable.py` (공용 `bl.py`): Blender 5.3으로 카트·트로티바이크·곤돌라·철탑·역·플라이어를 만들어 GLB로 내보내기. `gltfpack -kn -km` (곤돌라·철탑·역은 `-kv -noq` 추가, `summit.py`도 `-kn -km`)로 압축해 `web/models`에 둠
- `tools/cliff.py`: 클리프 워크 노선과 암벽을 swissTLM3D 선형과 0.5 m 표면 모델에서 생성 (`data/cliff.json`). `tools/gait.py`: CMU 모션 캡처(07_01, 35_22)를 걷기·달리기 데이터로 변환 (`data/gait.json`)
- `tools/summit.py`: 피르스트 정상 건물 (`models/summit.json`). 지붕과 벽은 swissBUILDINGS3D 3.0 실측 폴리곤, 테라스와 파라솔 위치는 10 cm 항공사진, 외장은 사진 참고. 곤돌라 역 외장은 추정. 원자료 `RAW/summit.pkl`, `RAW/dtm05/`(swissALTI3D 0.5 m)
- `tools/pack.py`: GLB를 JSON으로 감싸기 (공개 링크 방문자는 `.glb`를 받지 못함)
- `tests/fit.cjs fence|road|rider|steer`: 울타리·나뭇가지 간격, 손발 접촉, 조종 자동 검사. `close.cjs`: 근접 촬영
- `tests/shot.cjs` 장면 촬영, `play.cjs <활동> [perf]` 전 구간 자동 주행과 100 m별 부하, `cost.cjs` 항목별 부하, `ui.cjs` 조작 테스트, `play.cjs <활동> pilot` 자동 주행 옵션, `pop.cjs <활동> <거리>` 나무 튐 검사, `trees.cjs <low|high>` 3D 나무와 그림이 바뀔 때 윤곽·밝기 일치

출처: © swisstopo (swissALTI3D, swissSURFACE3D, SWISSIMAGE, swissTLM3D, 공식 지적도(Cadastral web map, 칸톤), swissBUILDINGS3D 3.0, VECTOR25), Mapzen Terrain Tiles / EU-DEM, Poly Haven (질감, fir_tree_01 가지, CC0), CMU Graphics Lab Motion Capture Database, 소: ["Cow"](https://sketchfab.com/3d-models/cow-99d333e3b4e4470a8d7d38436489c001) by Josué Boisvert, 질감 보완 Thunder, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (크기·자세·꼬리·색을 바꾸고 목줄과 종을 더함), 차량(모두 CC BY 4.0, 색·크기를 바꾸고 면을 줄임): ["Kiri '10"](https://sketchfab.com/3d-models/7fd6e15785fa4aa9bfd6e31eb7c97ba6) by Daniel Zhabotinsky, ["Ace '11"](https://sketchfab.com/3d-models/055ff8a21b8d4d279debca089e2fafcd) by Daniel Zhabotinsky, ["Sigil '07"](https://sketchfab.com/3d-models/22abe5284d4c4b55920b8462eb24a8c1) by Daniel Zhabotinsky, ["LCT 3000 '07"](https://sketchfab.com/3d-models/3be03b6a43aa41898c9ca806b8787052) by Daniel Zhabotinsky, ["Generic USA/EU Station wagon"](https://sketchfab.com/3d-models/c14f271c9d414b8e8d25e7cec3bb44f5) by Anserkon, ["Low Poly White Van"](https://sketchfab.com/3d-models/c07ae5e9ed614152a72acbed1026ffb9) by AirStudios, ["Mercedes Sprinter Passenger"](https://sketchfab.com/3d-models/d3029b62317c4956bd0a28140ffef83d) by kuwalol93, ["City Bus"](https://sketchfab.com/3d-models/dd99ebfc07e54d4fa674fd07b4bbef92) by PolyLabs
- 조작: 왼쪽 아래 영역(`#pad`)에서 처음 닿은 곳이 중립인 플로팅 스틱(`key.ax`, `key.ay`; 탈것은 불감대와 완만한 곡선), 오른쪽 동작 버튼. `ui.cjs out.jpg 3`이 스틱·지도 검사. `data/th_*.webp`는 여정 메뉴용 게임 화면

## 프레임
- `web/js/pace.js`: 출발할 때마다 화면이 가려진 동안 주사율을 재고, 매초 실제 프레임과 비교해 그림의 해상도, 풀, 먼 나무 순서로 줄이거나 되돌림. 브라우저가 60으로 묶어 둔 경우를 알아채고 화질을 되돌림. 마지막에 자리 잡은 값은 기억함. 어떤 화질이든 60fps를 넘겨 그리지 않음(`limit()`). "보통"과 "높음"도 느리면 해상도를 낮춤. 휴대폰과 태블릿의 "자동"은 "가볍게" 설정에서 시작. 한 장은 320만 화소까지만 그림(`main.js`의 `ROOF`, 검사: `node tests/size.cjs`): 맥 전체 화면을 화면 그대로 그리면 750만 화소라 그래픽 장치에 여유가 없음. `?dpr=`를 주면 이 상한도 없음. FPS 표시는 `실제 / 목표`. 검사: `node tests/pace.cjs`
- `web/js/still.js`: 움직이지 않는 것들을 400 m 칸으로 묶어 위치를 한 번만 계산하고, 안 보이는 칸은 통째로 건너뜀. 움직이는 것을 새로 만들면 `userData.live=true`를 붙일 것. 검사: `node tests/still.cjs`
- 해 그림자: 걷기와 카트 등에서는 100 m, 곤돌라와 비행에서는 146 m 앞에서 옅게 시작해 그 거리의 1/3쯤에서 다 진해짐(`world.js`의 `shFade()`). 그림자 지도 가장자리도 옅어짐. 나무 그림자는 나무 모형보다 멀리까지 닿으므로 목록이 따로 있음(`veg.js`의 `shades()`). 화면 옆으로 벗어난 나무는 빼고, 32~50 m 밖에서는 해를 향한 판 한 장만 그림. 검사: `node tests/shade.cjs cart|bike|gondola`
- 그림자 재사용: `web/js/keep.js`. 움직이지 않는 것(`still.js`의 칸, 나무)의 해 그림자는 한 번만 그려 두고 4~6 m 나아갈 때마다 새로 그림. 매 장면에는 그것을 복사하고 움직이는 것(탄 사람, 차, 캐빈, 소)만 덧그림. 그림자를 그리는 양이 40~70% 줄고 화면은 같음. 주소 끝 `?keep=0`은 매번 모두 그림. 검사: `node tests/keep.cjs`
- 땅 셰이더(`world.js`)는 길이 덮는 자리를 먼저 구해 그 아래 풀밭과 바위를 계산하지 않음. 비스듬한 질감을 읽는 횟수(`TUNE.aniso`)가 땅 비용의 절반이라 폰에서는 2로 제한
- 로딩: 준비 작업 사이마다 `breath()`(`web/js/breath.js`)로 브라우저가 화면을 그릴 틈을 줌. 셰이더와 그래픽 메모리 준비는 `main.js`의 `ahead()`가 로딩 그림 뒤에서 나눠 함. 로딩 그림과 막대는 transform으로만 움직여서 게임을 준비하는 동안에도 멈추지 않음. 검사: `node tests/load.cjs`
- 첫 비행(로딩 뒤 아이거에서 전경으로): 마을, 역, 자동차는 로딩 중에 받아 `ahead()`에서 비행 경로의 그림까지 미리 준비함. 해상도를 바꾸는 일도 한 장면을 멈추게 하므로, 로딩 그림 뒤에서 `gauge()`(`main.js`)가 한 장면의 시간을 재서 비행 해상도를 미리 정하고, 멈추면 다시 선명하게 그림. 공중에서는 그림자 지도를 새로 그리지 않음. 골짜기 땅은 1.5 km 밖에서 `floor.js`의 `sheet()`(12 m 간격)로 바뀜. 검사: `node tests/intro.cjs`
- 주소 끝에 `?stat=1`: 그 기기에서 잰 비행과 이동의 프레임, 가장 긴 장면, 해상도, 그래픽 장치를 화면 아래에 표시 (`web/js/stat.js`)
- 배포할 때 `tools/stamp.py`가 스크립트와 스타일 주소에 버전을 붙임. 폰에 남은 옛 파일과 새 파일이 섞이지 않음
- 풀 배치는 45fps가 넘으면 두 프레임에 한 번씩 갱신

## 도로 포장과 글라이더 역
- `tools/pave.py`: swissTLM3D `belagsart`(100 포장, 200 비포장)로 `data/pave.png` 생성. 트로티바이크 구간은 전부 포장, 카트 길은 1.24 km부터 보르트까지 포장(실제 주행 영상 기준). 아스팔트 알갱이는 해시라 반복 타일이 없음
- `mask` 알파는 길 중심선에서의 부호 있는 거리(`world.js`): 부호 없는 거리는 2.5 m 격자에서 얼룩이 됨
- `tools/glider_station.py`: 슈렉펠트 글라이더 역(`models/glide_station.json`)과 피르스트 쪽 기둥. 평면은 10 cm 항공사진, 외형은 사진 참고. 케이블 옆 뒤쪽 승강장 모양과 피르스트 쪽 기둥 세부는 추정
- 절벽은 `SLATE` 셰이더와 `cliff.js`의 판 모양 변위, 기본 태양은 9월 11일 12시 30분
- 클리프 워크 암벽: 단면을 한 줄씩 바깥으로 키워 굽은 곳에서도 서로 교차하지 않음(`tools/cliff.py`). 통로 안의 바위는 `cliff.js`의 `clear()`가 벽이나 바닥 아래로 옮기고, `lip()`가 깎인 벽 위의 잔디 처마를 함께 물림. `tests/clear.cjs high,low`: 통로 전 구간에 바위·지형이 들어오는지 검사
- 지름길 연결판과 난간은 `cliff.js`에서 격자 바닥 모서리에 맞춰 생성(예전에는 `tools/summit.py`)
- 소리: 전체 음량은 설정의 "소리 크기"(`audio.js`의 `level`)
- 자동 주행: 상단 `#au` 버튼, 카트·트로티바이크·걷기에서만 표시
- 카트 속도: 브레이크를 잡지 않으면 길 위에서는 오르막에서도 시속 15 km 아래로 떨어지지 않음(`drive()`의 `low`, 초속). 길 밖에서는 시속 8 km. 자동 주행 기준 평균 35, 최고 55 km/h
- 걷기 조작: 스틱·방향키는 카메라가 보는 방향 기준(`main.js`의 walk 단계), 좌우 폭은 `roam()`. 앞으로 걸을 때만 카메라가 길을 따라 천천히 돎. 두 손가락·휠로 확대(`zoom()`). `tests/walk.cjs`로 검사
- 현수교 케이블은 통로를 가로지르지 않는 난간 지점까지만 직선으로 연결. `tests/clear.cjs`가 케이블도 함께 검사
- 산 세밀도: `Terrain.r`이 단계별 거리. 3단계부터는 `Q.ridge`(10 m, 20 m, 40 m 격자가 닿는 거리)를 따로 써서 먼 능선이 톱니처럼 깨지지 않음. 단계 사이는 2배 가까이 벌려야 이음매가 안 생김. 측량 구역 밖 산은 `tools/fetch_ring.py`, `ring.py`(Mapzen zoom 12, 100 m 격자)
- 풀과 바위: `tools/nature.py`(Blender) → `models/nature.json`. 풀은 거리별로 이어짐: 가까이는 잎 포기, 9~84 m는 뭉치 그림(`tools/turf.py` → `data/t_turf.webp`), 그 밖은 땅 셰이더의 풀결(`world.js`의 `MEADOW`). 포기의 키는 자리로만 정해지고 거리에 따라서는 잎 폭과 명암만 서서히 드러나므로, 달려도 자라거나 줄지 않음. 자세한 모양과 간단한 모양은 같은 자리에서 바뀜(`span`). 느린 기기에서는 포기를 천천히 줄이고 남은 포기를 넓히며, 여유가 생기면 되돌림(`adapt`). 검사: `node tests/grass.cjs bike 1700`
- 소: `tools/cow.py COW.glb`(Blender, 무료 모델을 게임용으로 맞춤) → `models/cow.json`, `data/t_cow.webp`, `web/js/cows.js`. 목·머리·꼬리·다리·종은 버텍스 셰이더에서 움직이고 털색과 얼룩은 셰이더가 개체마다 바꿈. 종은 진자로 흔들리고, 종소리는 실제 소 떼 녹음에서 잰 배음으로 합성(`audio.js`의 `ring`). 트로티바이크 코스 옆 무리 위치는 `BIKE`이고 실제 방목 위치는 아님. 기울기 약 10도 이하인 풀밭에만 세움(`steep`). 검사: `node tests/cows.cjs`, 주행 소음과 비교한 종소리 크기는 `node tests/bells.cjs`
- 카트 발판: `peg_*`는 발목 위치, 판은 신발 밑창 각도(`SO`)로 놓임. 발은 `f.q`로 포크 회전을 따라감

### 색감·사람·바퀴 다듬기
- 색 보정: `world.js`의 `GRADE`. 톤 매핑 식 안에서 명암을 깊게, 빛은 따뜻하게, 그늘은 푸르게, 풀밭의 노란 기를 줄임. 화면을 한 번 더 그리지 않음. 주소 끝 `?grade=0`은 보정 전
- 바퀴가 튀기는 것: `spray.js`. 흙길은 흙먼지와 잔돌, 포장길은 먼지 없이 가끔 잔돌만, 길가는 풀잎(바닥 판정은 `world.js`의 `surface()`), 눈길은 눈가루. 브레이크를 잡거나 미끄러지면 더 많이. 점 420개를 돌려 쓰며 그리기 한 번이고, 프레임이 떨어지면 양을 줄임(`pace.g`). `?spray=0`은 끔. 검사: `node tests/spray.cjs`
- 속도 흐림(모션 블러): `web/js/rush.js`. 카트, 트로티바이크, 플라이어, 글라이더가 시속 18 km를 넘으면 화면 가장자리를 나아가는 방향으로 번지게 함. 가운데와 탄 사람은 선명하고, 하늘 쪽은 약하게. 프레임이 모자라면 스스로 꺼지고, 기기의 "동작 줄이기"를 켜면 쓰지 않음. `?blur=0`은 끔. 검사: `node tests/rush.cjs`
- 대기와 먼 바위는 회색에 가깝게(`haze`, 지형 셰이더의 `ro`), 구름은 위쪽 반구만 그리는 파노라마(`Sky`)로 더 선명하게 그림
- `tools/verge.py RAW web/data`: 항공사진에서 길가의 하얗게 뜬 자갈을 주변 풀 색으로 바꿈. 길가의 키 큰 풀은 `nature.py`의 `verge`
- `tools/hiker.py`, `hiker_shape.py`: 장난감 같은 주인공. 몸·옷·머리·배낭·헬멧을 거리 함수로 빚어 면을 줄이고, 색과 음영과 주름을 텍스처 한 장에 구움 (`pip install bpy scikit-image scipy`)
- 주인공은 어른보다 팔다리가 짧아서, `models.js`의 `fit()`이 손과 발이 손잡이와 발판에 닿을 때까지 엉덩이를 옮김. 검사: `node tests/fit.cjs rider` (mm)
- 손은 `hand()`가 줄이나 손잡이를 주먹 한가운데로 통과시킴. 손가락이 줄을 가로질러 감도록 손목을 꺾고, 팔은 거기에 맞춰 따라감. `wrap()`은 손잡이 굵기에 맞춰 손가락 마디를 하나씩 둘러, 손잡이가 손을 뚫지 않게 함
- 눈은 `blink()`가 1.6~8초마다 불규칙하게 감았다 뜨게 함(눈을 가는 선으로 누른 모양을 모프로 섞음). 고개는 `main.js`의 `gaze()`가 앞에 올 커브 쪽을 찾고 `face()`가 돌림
- 카트와 트로티바이크는 `settle()`이 바퀴마다 화면에 그려지는 땅(`ground`)에 맞춰 세움. 검사: `node tests/wheels.cjs` (mm, 음수면 파묻힘)
- 배낭끈(`ribbon`)은 재킷 표면을 따라가는 납작한 띠이고 재킷과 같은 뼈 가중치를 써서 몸과 함께 휨. 배낭 등판은 재킷 모양에 맞춘 패드(`pad`)로 빈틈을 채움
- 일시정지 중에도 화면을 밀어 둘러보고 확대할 수 있음. 검사: `node tests/pause.cjs`
- 되감기(`rewind.js`): 카트와 트로티바이크에서 버튼이나 Z 키를 누르는 동안 지나온 길을 거꾸로 감음. 주행을 초당 30번 기록(`Tape`)하고, 누르는 동안만 화면에 비디오테이프 효과(`Vhs`)를 입힘. 주행 시간은 되돌리지 않음. 검사: `node tests/rewind.cjs bike|cart`

## 코스 주변 건물과 울타리
- 건물은 측량된 높이와 위치 그대로 배치. 코스는 `build.py`의 `clear()`가 벽에서 3.1 m 떨어지게 옮기고, 그래도 닿는 집만 최대 1.6 m 뒤로 물림. `routes[n].lim`은 벽까지 남은 거리이고 `fences()`의 `edge`가 충돌 한계로 사용
- 카트·트로티바이크 길에는 통나무 울타리가 없음. 카트 급커브의 주황색 안전망, 보르트 아래 초지의 가는 말뚝과 전기선만 있음(위치는 추정)
- `tests/houses.cjs`: 파묻힌 집, 뜬 벽, 길을 막는 벽과 처마 검사. 언덕 쪽 처마가 땅 높이에 가까운 건물 34채는 허용(두 코스에서 모두 66 m 이상 떨어져 있고 측량값 그대로)
- 공기와 구름: 먼 산의 푸른 안개는 `haze()`(300 m 안쪽은 거의 영향 없음) (`world.js`). 먼 바위의 눈은 경사와 고도, 북쪽 비탈 여부로 정함
- 가문비나무: `tools/bough.py TEXTURE_DIR web/data/t_fir.webp`로 스캔한 잔가지를 곁가지 그림 8칸으로 합치고, `tools/tree.py web/models/tree.json`이 곁가지 약 640~940장으로 세 가지 모양을 만듦(무작위 순서라 앞부분만 그려도 같은 나무). 멀어질수록 곁가지 수를 줄이며 넓히고, 그다음은 `Trees.impostor()`가 시작할 때 같은 나무를 16방향 × 2높이로 찍은 그림(밝기 + 면 방향)이 같은 각도로 이어받음. 260 m 안의 나무는 화질과 관계없이 모두 서 있음

## 걸어서 가는 곳
- 바흐알프 호수: `tools/lake.py RAW web/data`가 swissALTI3D 2.5 m 격자와 항공사진으로 `lake.png`, `lakem.png`, `c_lake.webp`, `lake.json`을 만듦(수면 2,266.1 m와 2,258.4 m는 측량값, 물속 깊이는 추정). 물은 `places.js`의 `Lakes`가 거울 카메라로 산과 하늘을 비추고, 호수 가까이에 있을 때만 그림
- 피르스트 뷰 전망대(First View, 2023년 개장): 위치와 기둥 크기는 항공사진에서 재고, 세로 살 난간·콘크리트 계단·톱니 모양 발판 7장은 [융프라우철도의 공개 사진](https://www.jungfrau.ch/en-gb/corporate/news/grindelwald-first-first-view-vantage-platform-now-open/)을 보고 만듦(사진은 저장소에 없음). 북쪽에서 찍은 사진과 같은 시점으로 맞춰 계단·콘크리트·바위 턱을 비교했고, 앞길과 난간 위치는 10 cm 항공사진에서 땀. 콘크리트가 땅에 묻히도록 전망대는 측량값보다 0.6 m 낮고, 바로 밑 바위는 사진에 맞춰 덧댄 것이라 측량 그대로가 아님. 난간 살 간격 같은 세부 치수는 추정
- 돌집 대피소와 벤치: `web/js/hut.js`. 위치와 크기는 swissSURFACE3D 0.5 m, 모습은 2017년 6월에 직접 찍은 사진을 참고(사진은 저장소에 없음).
- 바흐알프 호수 산책로: 항공사진에서 자갈(밝고 색 없는 땅)을 골라 길 가운데 선과 폭을 만듦(`tools/lake.py` → `lake.json`의 `trail`, `lakem.png` 1.25 m 간격). 피르스트 쪽에서 출발해 대피소를 지나 북서쪽 굽잇길까지 711 m. 대피소 앞 벤치 둘은 항공사진 위치, 물가 벤치 셋은 길과 평행하게 놓은 것
- 호수에서는 길에 묶이지 않고 자유롭게 걸음(`main.js`의 `wander()`, 막는 곳은 `places.js`의 `free()`: 물, 건물, 벤치, 약 46°보다 가파른 땅, 정밀 지형 바깥). 두 호수는 수면 높이가 달라(2,266.1 m, 2,258.4 m) 거울도 따로 그리고, 둘 다 보이면 한 프레임씩 번갈아 그림. 달리기는 어디서나 버튼(키보드는 Shift+방향)을 누를 때만
- 피르스트 뷰 전망대의 기둥 높이(2,185.3 m), 난간 끝(2,186.5 m), 발판 높이는 swissSURFACE3D 0.5 m에서 읽음
- 피르스트 뷰는 계단 앞에서 시작하고(`FOOT`), 자동 걷기는 아이거가 정면인 서쪽 발판에서 멈춤(`STOP`, `gaze`). 그 뒤로는 끝 발판까지 직접 걸을 수 있음
- 도착 안내창은 잠시 뒤, 또는 화면을 돌려 보는 순간 왼쪽 위 작은 표시로 접힘(`main.js`의 `card()`). 표시를 누르면 다시 열림
- 평지붕(`web/js/roof.js`): 역과 식당 사이 통로 지붕은 항공사진에서 주변과 이어진 풀밭이라 풀밭 셰이더와 풀잎을 쓰고, 매표소 지붕은 사진 색을 그대로 씀
- 전망대 아래 바위: 높이 자료는 위에서 잰 것이라 벼랑 끝 아래를 모름. 벼랑 끝에서 클리프 워크 뒤 절벽까지 안으로 기울여 이음(`places.js`의 `under()`, 모양은 추정). `tests/rock.cjs`가 길 앞을 막는 바위와 머리 위 공간을 검사
- 앉기: 벤치 옆에서 `E` 키나 앉기 버튼, 움직이면 일어남
- 검사: `node tests/places.cjs`
- 호수를 둘러싼 산: `tools/near.py RAW web/data`가 swissALTI3D 2 m와 SWISSIMAGE를 내려받아 4.8 × 3.2 km를 `near.png`(2.5 m 높이)와 `n0`~`n4.webp`(0.8 m 사진)로 만듦. 사진 속 그늘은 밝혀서 게임의 그림자와 겹치지 않게 함. 지형 셰이더의 `crisp()`가 사진의 잔무늬를 살림
- 지도로 이동: 지도(`main.js`의 `bigMap()`)를 누르면 `pick()`이 갈 곳을 정함. 호수에서는 누른 자리(물이면 가장 가까운 물가), 그 밖에서는 가장 가까운 코스 위의 지점. 중간부터 시작한 주행은 최고 기록에 남지 않음. 검사: `node tests/travel.cjs`
- 모든 코스에서 보이는 산: `tools/wide.py RAW web/data`가 슈바르츠호른부터 아이거, 베터호른까지 12.3 × 12.3 km를 `w0`~`w8.webp`(2 m 사진)로 만듦. 그 바깥은 `m*.webp`(5 m). 해발 1,750 m 위의 그늘만 밝힘(숲은 어두운 그대로)

## 패러글라이딩
- `web/js/para.js`: 정해진 선이 없는 자유 비행. 이륙장(2,118 m)과 착륙장 보드미의 위치는 OpenStreetMap(© OpenStreetMap contributors, ODbL)의 활공장 표시를 따르고, 착륙 과녁만 헛간을 피해 같은 풀밭에서 28 m 아래로 옮김
- 비행: 순항 50 km/h, 하강 초속 2.7 m, 가속 63 km/h. 실제 날개(약 40 km/h, 초속 1.1 m)보다 빨리 내려와 4~5분에 끝남. 많이 기울이면 빨리 내려가고, 브레이크는 속도를 잠깐 높이로 바꿔 착지를 부드럽게 함
- 나무와 지붕 위에서는 `lid()`가 날개를 살짝 밀어 올려 부딪히지 않음. 케이블과의 충돌은 계산하지 않음
- 날개: 44칸, 정점 색. 브레이크를 당기면 뒷전과 조종줄이 함께 내려옴. 하네스는 앉은 모양과 선 모양 사이를 모프로 오감
- 검사: `node tests/para.cjs`

## 날씨와 로딩 화면

- `web/js/weather.js`: 설정의 날씨(맑음, 눈 내림, 맑은 설경). 내리는 눈은 보는 사람을 따라다니는 점 구름 하나이고, 쌓인 눈은 `world.js`의 `env()`에서 모든 재질에 같은 규칙(하늘을 향한 면이 하얘짐)으로 칠합니다. `uSnow`가 0이면 맑은 날과 똑같습니다. 주소에 `?w=snow`를 붙이면 바로 눈이 옵니다.
- 소는 바흐알프 호수에도 있습니다(`main.js`의 `LAKECOWS`). 산책로와 물가를 피해 서고, 걸어서 통과할 수 없습니다.
- 로딩 화면의 아이거 북벽 일출(`data/eiger_0.webp`, `eiger_1.webp`)은 이 게임의 지형을 `tools/sunrise.cjs`로 그린 것입니다. 받은 만큼 햇빛이 봉우리에서 아래로 내려옵니다.
- 검사: `node tests/weather.cjs`

## 걷기 동작과 키보드

- 걷기·달리기는 CMU 모션 캡처(`data/gait.json`)를 `models.js`의 `gait()`가 재생합니다. 캡처에는 무릎이 완전히 펴진 순간의 방향이 없어 왼무릎이 옆으로 튀었으므로, 무릎은 늘 발끝 쪽으로 굽히고 좌우는 `even()`으로 고르게 맞춥니다.
- 키보드(`web/js/keys.js`): WASD·방향키 이동과 핸들, Shift 달리기·가속, Space 멈춤·브레이크, F 자동, Z 되감기, E 앉기, C 시점, M 여정, P·Esc 일시정지, R 두 번 처음부터, H 키 안내.
- 검사: `node tests/gait.cjs`, `node tests/keys.cjs`

## 하늘에서 고르기 (첫 화면)

- `web/js/air.js`: 로딩 그림(`data/eiger_*.webp`)을 찍은 자리와 똑같은 화각에서 3D로 이어받아 뒤로 물러나며 올라갑니다. 다섯 곳(그린델발트, 보르트, 피르스트, 슈렉펠트, 바흐알프 호수)을 누르면 다가가고, 거기서 시작하는 체험을 카드로 고릅니다. 게임 중에는 여정 메뉴의 "하늘에서 고르기"로 엽니다.
- 메뉴 사진은 게임 화면을 `node tools/thumbs.cjs 폴더`로 찍고 `python3 tools/thumbs.py 폴더`로 줄인 것입니다. 모습이 바뀌면 다시 찍습니다.
- 검사: `node tests/air.cjs 390x800`

## 도로, 터미널, 차량

- 골짜기 바닥(슈벤디~마을 중심, 2.9 × 1.15 km)은 항공사진을 깔지 않고 설계도처럼 그립니다
  1. `tools/ground.py RAW web/data`: 공식 지적도, SWISSIMAGE, 고도 자료에서 무엇이 어디 있는지 읽습니다 (중간 결과와 풀밭 색 `valley_c.webp`)
  2. `tools/town.py RAW web/data`: swissTLM3D로 도로 중심선, 폭, 높이, 다리, 건널목을 정합니다 (`town.json`)
  3. `tools/plan.py RAW web/data`: 도로, 인도, 자갈밭, 승강장, 강의 윤곽을 매끈한 선으로 만들고, 그 사이 땅을 완만한 비탈로 깎고, 자리가 모자란 곳에만 옹벽을 세웁니다. 삼각형의 변이 윤곽선을 그대로 따라가므로 톱니가 생기지 않습니다 (`valley.png` 지형, `valley_a/b.webp` 경계까지의 거리). `pip install shapely triangle numba` 필요
  4. `floor.js`가 이 지형을 풀밭, 아스팔트, 인도, 자갈밭으로 칠합니다
- 강: 물길마다 가운데 선, 폭, 수면 높이를 재서 따로 만든 수면이 하류로 흐릅니다 (`floor.js`의 `rivers`)
- 주차된 차와 주차선: `tools/parked.py RAW web/data`가 항공사진에서 차의 자리, 방향, 색을 찾아 `valley.json`에 씁니다
- `roads.js`는 다리, 옹벽, 건널목 상판, 차선, 횡단보도, 회전교차로, 버스 정류장, 지하차도, 톱니 선로만 만듭니다
- 순서: `rail.py` → `ground.py` → `town.py` → `plan.py` → `parked.py`
- 그린델발트 터미널: `tools/vbahn.py` → `models/vbahn.json`. `vbahn.js`가 아이거 익스프레스와 멘리헨 케이블을 움직임
- 차량: `tools/cars.py GLB_DIR OUT.glb`가 무료 모델 8종을 가까운 모습과 먼 모습으로 정리 → `models/cars.json`. `traffic.js`가 차로, 교차로 양보, 앞차 간격을 계산
- 곤돌라: 모든 캐빈이 하나의 시간표를 따르므로 간격이 일정하고, 일시정지하면 함께 멈춤
- 검사: `node tests/town.cjs`(선로와 도로 위 장애물, 철로 높이), `tests/traffic.cjs`(8분 교통), `tests/cabins.cjs`(캐빈 간격과 정지)
