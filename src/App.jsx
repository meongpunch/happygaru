import React, { useState, useEffect, useRef } from 'react'
import './App.css'

// ==================== 사운드 함수 ====================
// MVP: 사운드는 구조만 만들고 실제 재생은 나중에 구현
const playPetSound = () => {
  console.log('🐶 강아지 행복 소리 재생')
}

const playGrowlSound = () => {
  console.log('🐕 강아지 으르렁 소리 재생')
}

const playJumpScareSound = () => {
  console.log('😱 점프스케어 소리 재생')
}

// ==================== App 컴포넌트 ====================
export default function App() {
  // 게임 상태 관리
  const [gameState, setGameState] = useState('start') // 'start', 'playing', 'gameOver'
  const [petState, setPetState] = useState('idle') // 'idle', 'happy', 'nervous', 'angry', 'jumpscare'
  const [score, setScore] = useState(0) // 누적 멈춘 시간
  const [highScore, setHighScore] = useState(0) // 최고 기록
  const [currentStopTime, setCurrentStopTime] = useState(0) // 현재 멈춘 시간
  const [timeLimit, setTimeLimit] = useState(0) // 현재 랜덤 제한 시간
  const [showHint, setShowHint] = useState(false) // 처음 한 번만 힌트 표시
  
  // 참조값 (리렌더링 영향 없음)
  const isStroking = useRef(false) // 현재 쓰다듬는 중인지
  const stopTimerRef = useRef(null) // 멈춘 시간 타이머
  const petRef = useRef(null) // 강아지 요소 참조
  const sessionStartedRef = useRef(false) // 게임 세션 시작 여부
  const currentStopTimeRef = useRef(0) // 현재 멈춘 시간 참조값

  // 초기화: localStorage에서 최고 기록 로드
  useEffect(() => {
    const savedHighScore = localStorage.getItem('dogGameHighScore')
    if (savedHighScore) {
      setHighScore(parseFloat(savedHighScore))
    }
  }, [])

  // ==================== 게임 로직 함수 ====================

  // 랜덤 제한 시간 생성 (확률 분포)
  // - 3초 안: 70%
  // - 5초 안: 25%
  // - 7초 안: 4%
  // - 10초 안: 1%
  const generateTimeLimit = () => {
    const rand = Math.random()
    
    if (rand < 0.70) {
      // 70%: 1.5 ~ 3초
      return Math.random() * 1.5 + 1.5
    } else if (rand < 0.95) {
      // 25%: 3 ~ 5초
      return Math.random() * 2 + 3
    } else if (rand < 0.99) {
      // 4%: 5 ~ 7초
      return Math.random() * 2 + 5
    } else {
      // 1%: 7 ~ 10초
      return Math.random() * 3 + 7
    }
  }

  // 게임 시작
  const startGame = () => {
    setGameState('playing')
    setPetState('idle')
    setScore(0)
    setCurrentStopTime(0)
    currentStopTimeRef.current = 0
    setTimeLimit(generateTimeLimit())
    setShowHint(true)
    isStroking.current = false
    sessionStartedRef.current = true
    playPetSound()
  }

  // 게임 오버
  const gameOver = () => {
    setGameState('gameOver')
    setPetState('jumpscare')
    
    // 최고 기록 업데이트
    if (score + currentStopTimeRef.current > highScore) {
      const finalScore = score + currentStopTimeRef.current
      setHighScore(finalScore)
      localStorage.setItem('dogGameHighScore', finalScore.toFixed(1))
    }
    
    playJumpScareSound()
    
    // 점프스케어 애니메이션 후 상태 유지
    setTimeout(() => {
      setPetState('jumpscare')
    }, 100)
  }

  // 쓰다듬기 시작 (마우스 또는 터치)
  const startStroking = (e) => {
    if (gameState !== 'playing') return

    const rect = petRef.current.getBoundingClientRect()
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY

    // 강아지 영역 확인
    if (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    ) {
      // 최초 터치 후 힌트 숨김
      if (showHint) {
        setShowHint(false)
      }

      // 멈춘 시간을 누적 점수에 더하기
      if (currentStopTimeRef.current > 0) {
        const roundedStopTime = Math.round(currentStopTimeRef.current * 10) / 10
        setScore((prev) => prev + roundedStopTime)
      }

      isStroking.current = true
      setPetState('happy')
      playPetSound()
      
      // 멈춘 시간 초기화
      setCurrentStopTime(0)
      currentStopTimeRef.current = 0

      // 멈춘 시간 타이머 제거
      if (stopTimerRef.current) {
        clearInterval(stopTimerRef.current)
        stopTimerRef.current = null
      }
    }
  }

  // 쓰다듬기 중 (마우스 또는 터치 이동)
  const stroking = (e) => {
    if (gameState !== 'playing' || !isStroking.current) return

    const rect = petRef.current.getBoundingClientRect()
    const clientX = e.touches ? e.touches[0].clientX : e.clientX
    const clientY = e.touches ? e.touches[0].clientY : e.clientY

    // 강아지 영역을 벗어나면 쓰다듬기 중지
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      stopStroking()
    }
  }

  // 쓰다듬기 중지 (마우스 뗨 또는 터치 끝)
  const stopStroking = () => {
    if (!isStroking.current) return

    isStroking.current = false
    setPetState('idle')
    playGrowlSound()

    // 새로운 제한 시간 설정
    const newTimeLimit = generateTimeLimit()
    setTimeLimit(newTimeLimit)

    // 멈춘 시간 누적 시작
    if (stopTimerRef.current) {
      clearInterval(stopTimerRef.current)
    }

    stopTimerRef.current = setInterval(() => {
      setCurrentStopTime((prev) => {
        const newStopTime = prev + 0.1
        currentStopTimeRef.current = newStopTime

        // 제한 시간 초과 시 게임오버
        if (newStopTime >= newTimeLimit) {
          clearInterval(stopTimerRef.current)
          // 마지막 멈춘 시간을 점수에 추가
          const roundedFinalTime = Math.round(newStopTime * 10) / 10
          setScore((prevScore) => prevScore + roundedFinalTime)
          gameOver()
          return newStopTime
        }

        return newStopTime
      })
    }, 100)
  }

  // 마우스/터치 이벤트 핸들러
  useEffect(() => {
    const handleMouseDown = startStroking
    const handleMouseMove = stroking
    const handleMouseUp = stopStroking

    const handleTouchStart = startStroking
    const handleTouchMove = stroking
    const handleTouchEnd = stopStroking

    window.addEventListener('mousedown', handleMouseDown)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)

    window.addEventListener('touchstart', handleTouchStart)
    window.addEventListener('touchmove', handleTouchMove)
    window.addEventListener('touchend', handleTouchEnd)

    return () => {
      window.removeEventListener('mousedown', handleMouseDown)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)

      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)

      if (stopTimerRef.current) {
        clearInterval(stopTimerRef.current)
      }
    }
  }, [gameState])

  // ==================== UI 렌더링 ====================

  return (
    <div className="app">
      {/* 시작 화면 */}
      {gameState === 'start' && (
        <div className="screen start-screen">
          <div className="screen-content">
            <h1 className="game-title">🐶 Happy Dog</h1>
            <p className="game-subtitle">강아지 쓰다듬기</p>
            <div className="start-pet-emoji">🐶</div>
            <p className="instructions">
              마우스나 손가락으로 강아지를 쓰다듬어줘!<br />
              멈춘 시간이 길수록 점수가 높아져!<br />
              하지만 너무 오래 멈추면... 위험해! 😨
            </p>
            <button className="btn btn-primary" onClick={startGame}>
              게임 시작
            </button>
          </div>
        </div>
      )}

      {/* 게임 화면 */}
      {gameState === 'playing' && (
        <div className="screen game-screen">
          <div className="game-header">
            <div className="score-display">
              <div className="score-item">
                <span className="score-label">현재 점수</span>
                <span className="score-value">{(score + currentStopTime).toFixed(1)}</span>
              </div>
              <div className="score-item">
                <span className="score-label">최고 기록</span>
                <span className="score-value">{highScore.toFixed(1)}</span>
              </div>
            </div>
          </div>

          <div className="game-area">
            {/* 강아지 */}
            <div
              ref={petRef}
              className={`pet pet-${petState} ${
                isStroking.current ? 'stroking' : ''
              }`}
              draggable="false"
            >
              <div className="pet-emoji">🐶</div>
            </div>

            {/* 손 커서 지시 */}
            {!isStroking.current && showHint && (
              <div className="hand-hint">
                👆 여기를 쓰다듬어줘!
              </div>
            )}
          </div>
        </div>
      )}

      {/* 게임 오버 화면 */}
      {gameState === 'gameOver' && (
        <div className="screen game-over-screen">
          <div className="jumpscare-overlay" />
          <div className="screen-content">
            <div className="gameover-emoji">😱</div>
            <h2 className="gameover-title">게임 오버!</h2>
            <div className="gameover-stats">
              <div className="stat-item">
                <span className="stat-label">최종 점수</span>
                <span className="stat-value">{score.toFixed(1)}</span>
              </div>
              <div className="stat-item">
                <span className="stat-label">최고 기록</span>
                <span className="stat-value">{highScore.toFixed(1)}</span>
              </div>
            </div>
            {score > highScore && (
              <p className="new-record">🎉 새로운 기록!</p>
            )}
            <button className="btn btn-primary" onClick={startGame}>
              다시 시작
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
