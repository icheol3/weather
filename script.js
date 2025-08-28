
// 경기도 주요 도시 격자 좌표 (기상청 격자 좌표계)
const CITY_COORDINATES = {
    ansan: { nx: 58, ny: 121, name: '안산시' },
    suwon: { nx: 60, ny: 121, name: '수원시' },
    seongnam: { nx: 63, ny: 124, name: '성남시' },
    yongin: { nx: 64, ny: 119, name: '용인시' },
    bucheon: { nx: 56, ny: 125, name: '부천시' },
    anyang: { nx: 59, ny: 123, name: '안양시' },
    pyeongtaek: { nx: 62, ny: 114, name: '평택시' },
    gimpo: { nx: 55, ny: 128, name: '김포시' }
};

// API 설정
const API_CONFIG = {
    endpoint: 'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst',
    serviceKey: 'k0UpFaP6kGXA23DhrBWhH38LjoEnBuPajAgpU99zdb1C7hW7Q33ifJ4flJKU1LWrLxML064CcmZrYU%2FnSAioyg%3D%3D'
};

// DOM 요소
const citySelect = document.getElementById('citySelect');
const getWeatherBtn = document.getElementById('getWeatherBtn');
const loading = document.getElementById('loading');
const weatherInfo = document.getElementById('weatherInfo');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');

// 날씨 정보 표시 요소
const selectedCity = document.getElementById('selectedCity');
const currentTime = document.getElementById('currentTime');
const temperature = document.getElementById('temperature');
const weatherIcon = document.getElementById('weatherIcon');
const weatherStatus = document.getElementById('weatherStatus');
const humidity = document.getElementById('humidity');
const windSpeed = document.getElementById('windSpeed');
const visibility = document.getElementById('visibility');
const precipitation = document.getElementById('precipitation');

// 이벤트 리스너
getWeatherBtn.addEventListener('click', getWeatherData);
citySelect.addEventListener('change', () => {
    hideAllSections();
});

// 현재 시간 업데이트
function updateCurrentTime() {
    const now = new Date();
    const timeString = now.toLocaleString('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    if (currentTime) {
        currentTime.textContent = timeString;
    }
}

// 1초마다 시간 업데이트
setInterval(updateCurrentTime, 1000);
updateCurrentTime();

// 모든 섹션 숨기기
function hideAllSections() {
    loading.classList.add('hidden');
    weatherInfo.classList.add('hidden');
    errorMessage.classList.add('hidden');
}

// 로딩 표시
function showLoading() {
    hideAllSections();
    loading.classList.remove('hidden');
    getWeatherBtn.disabled = true;
}

// 로딩 숨기기
function hideLoading() {
    loading.classList.add('hidden');
    getWeatherBtn.disabled = false;
}

// 에러 표시
function showError(message) {
    hideAllSections();
    errorText.textContent = message;
    errorMessage.classList.remove('hidden');
}

// 날씨 정보 표시
function showWeatherInfo() {
    hideAllSections();
    weatherInfo.classList.remove('hidden');
}

// 날씨 코드에 따른 아이콘 및 상태 반환
function getWeatherInfo(pty, sky) {
    // PTY (강수형태): 0-없음, 1-비, 2-비/눈, 3-눈, 4-소나기
    // SKY (하늘상태): 1-맑음, 3-구름많음, 4-흐림
    
    if (pty > 0) {
        switch(pty) {
            case 1:
                return { icon: 'fas fa-cloud-rain', status: '비' };
            case 2:
                return { icon: 'fas fa-cloud-meatball', status: '비/눈' };
            case 3:
                return { icon: 'fas fa-snowflake', status: '눈' };
            case 4:
                return { icon: 'fas fa-cloud-showers-heavy', status: '소나기' };
            default:
                return { icon: 'fas fa-cloud-rain', status: '강수' };
        }
    } else {
        switch(sky) {
            case 1:
                return { icon: 'fas fa-sun', status: '맑음' };
            case 3:
                return { icon: 'fas fa-cloud-sun', status: '구름많음' };
            case 4:
                return { icon: 'fas fa-cloud', status: '흐림' };
            default:
                return { icon: 'fas fa-sun', status: '맑음' };
        }
    }
}

// API 호출을 위한 날짜/시간 형식 생성
function getFormattedDateTime() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hour = String(now.getHours()).padStart(2, '0');
    
    return {
        base_date: `${year}${month}${day}`,
        base_time: `${hour}00`
    };
}

// 날씨 데이터 가져오기
async function getWeatherData() {
    const selectedCityCode = citySelect.value;
    
    if (!selectedCityCode) {
        showError('도시를 선택해주세요.');
        return;
    }

    const cityInfo = CITY_COORDINATES[selectedCityCode];
    if (!cityInfo) {
        showError('선택한 도시의 좌표 정보를 찾을 수 없습니다.');
        return;
    }

    showLoading();

    try {
        const { base_date, base_time } = getFormattedDateTime();
        
        const params = new URLSearchParams({
            serviceKey: API_CONFIG.serviceKey,
            pageNo: '1',
            numOfRows: '1000',
            dataType: 'JSON',
            base_date: base_date,
            base_time: base_time,
            nx: cityInfo.nx.toString(),
            ny: cityInfo.ny.toString()
        });

        const apiUrl = `${API_CONFIG.endpoint}?${params}`;
        const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(apiUrl)}`;
        
        const response = await fetch(proxyUrl, {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log('API Response:', data); // 디버깅용

        if (data.response?.header?.resultCode !== '00') {
            throw new Error(data.response?.header?.resultMsg || 'API 호출 실패');
        }

        const items = data.response?.body?.items?.item;
        if (!items || items.length === 0) {
            throw new Error('날씨 데이터가 없습니다.');
        }

        parseAndDisplayWeather(items, cityInfo.name);
        
    } catch (error) {
        console.error('Weather API Error:', error);
        
        // 테스트용 임시 데이터 표시
        console.log('API 호출 실패로 인해 테스트 데이터를 표시합니다.');
        const mockData = [
            { category: 'T1H', obsrValue: '22.5' },
            { category: 'REH', obsrValue: '65' },
            { category: 'PTY', obsrValue: '0' },
            { category: 'SKY', obsrValue: '1' },
            { category: 'WSD', obsrValue: '2.3' },
            { category: 'RN1', obsrValue: '0' }
        ];
        
        parseAndDisplayWeather(mockData, cityInfo.name);
        
        // 에러 메시지도 함께 표시
        setTimeout(() => {
            const errorDiv = document.createElement('div');
            errorDiv.style.cssText = `
                position: fixed; top: 20px; right: 20px; 
                background: #fed7d7; border: 1px solid #feb2b2; 
                color: #c53030; padding: 12px 16px; border-radius: 8px;
                z-index: 1000; font-size: 14px; max-width: 300px;
            `;
            errorDiv.textContent = 'API 연결 실패 - 테스트 데이터를 표시중입니다';
            document.body.appendChild(errorDiv);
            
            setTimeout(() => errorDiv.remove(), 5000);
        }, 500);
        
    } finally {
        hideLoading();
    }
}

// 날씨 데이터 파싱 및 표시
function parseAndDisplayWeather(items, cityName) {
    // 데이터 파싱을 위한 객체
    const weatherData = {
        T1H: null,  // 기온
        REH: null,  // 습도
        PTY: null,  // 강수형태
        SKY: null,  // 하늘상태
        WSD: null,  // 풍속
        VVV: null,  // 가시거리 (vertical visibility)
        RN1: null   // 1시간 강수량
    };

    // 데이터 추출
    items.forEach(item => {
        const category = item.category;
        const value = item.obsrValue;
        
        if (weatherData.hasOwnProperty(category)) {
            weatherData[category] = value;
        }
    });

    console.log('Parsed Weather Data:', weatherData); // 디버깅용

    // UI 업데이트
    selectedCity.textContent = cityName;
    
    // 기온
    if (weatherData.T1H !== null) {
        temperature.textContent = Math.round(parseFloat(weatherData.T1H));
    }
    
    // 습도
    if (weatherData.REH !== null) {
        humidity.textContent = `${weatherData.REH}%`;
    }
    
    // 풍속
    if (weatherData.WSD !== null) {
        windSpeed.textContent = `${weatherData.WSD}m/s`;
    }
    
    // 강수량
    if (weatherData.RN1 !== null) {
        const rain = parseFloat(weatherData.RN1);
        precipitation.textContent = rain > 0 ? `${rain}mm` : '0mm';
    }
    
    // 가시거리 (임시값 - API에서 제공되지 않는 경우가 많음)
    visibility.textContent = '10km';
    
    // 날씨 아이콘 및 상태
    const ptyValue = parseInt(weatherData.PTY) || 0;
    const skyValue = parseInt(weatherData.SKY) || 1;
    const weatherInfo = getWeatherInfo(ptyValue, skyValue);
    
    weatherIcon.className = weatherInfo.icon;
    weatherStatus.textContent = weatherInfo.status;

    showWeatherInfo();
}

// 초기화
document.addEventListener('DOMContentLoaded', function() {
    hideAllSections();
    updateCurrentTime();
});
