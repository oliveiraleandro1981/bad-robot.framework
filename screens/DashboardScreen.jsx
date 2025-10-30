import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DRIVING_LIMIT_SECONDS = 5.5 * 3600;
const REQUIRED_BREAK_SECONDS = 30 * 60;
const DRIVING_WARNING_SECONDS = 30 * 60;
const INTER_JOURNEY_REST_SECONDS = 11 * 3600;

const formatTime = (seconds) => {
  const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
  const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
  const s = (seconds % 60).toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
};

export default function DashboardScreen() {
  const [status, setStatus] = useState('Fora de Serviço');
  const [continuousDrivingTime, setContinuousDrivingTime] = useState(DRIVING_LIMIT_SECONDS);
  const [dailyJourneyTime, setDailyJourneyTime] = useState(0);
  const [breakTime, setBreakTime] = useState(0);
  const [alertShown, setAlertShown] = useState({ driving: false, break: false });
  const [lastLogTime, setLastLogTime] = useState(null);
  const [journeyEndTime, setJourneyEndTime] = useState(null);

  const intervalRef = useRef(null);

  useEffect(() => {
    const loadState = async () => {
      try {
        const savedStatus = await AsyncStorage.getItem('status');
        const savedContinuousDrivingTime = await AsyncStorage.getItem('continuousDrivingTime');
        const savedDailyJourneyTime = await AsyncStorage.getItem('dailyJourneyTime');
        const savedBreakTime = await AsyncStorage.getItem('breakTime');
        const savedLastLogTime = await AsyncStorage.getItem('lastLogTime');
        const savedJourneyEndTime = await AsyncStorage.getItem('journeyEndTime');

        if (savedStatus) setStatus(savedStatus);
        if (savedContinuousDrivingTime) setContinuousDrivingTime(JSON.parse(savedContinuousDrivingTime));
        if (savedDailyJourneyTime) setDailyJourneyTime(JSON.parse(savedDailyJourneyTime));
        if (savedBreakTime) setBreakTime(JSON.parse(savedBreakTime));
        if (savedLastLogTime) setLastLogTime(new Date(JSON.parse(savedLastLogTime)));
        if (savedJourneyEndTime) setJourneyEndTime(new Date(JSON.parse(savedJourneyEndTime)));

      } catch (error) {
        console.error("Failed to load state from storage", error);
      }
    };
    loadState();
  }, []);

  useEffect(() => {
    const saveState = async () => {
      try {
        await AsyncStorage.setItem('status', status);
        await AsyncStorage.setItem('continuousDrivingTime', JSON.stringify(continuousDrivingTime));
        await AsyncStorage.setItem('dailyJourneyTime', JSON.stringify(dailyJourneyTime));
        await AsyncStorage.setItem('breakTime', JSON.stringify(breakTime));
        if (lastLogTime) await AsyncStorage.setItem('lastLogTime', JSON.stringify(lastLogTime));
        if (journeyEndTime) await AsyncStorage.setItem('journeyEndTime', JSON.stringify(journeyEndTime));
      } catch (error) {
        console.error("Failed to save state to storage", error);
      }
    };
    saveState();
  }, [status, continuousDrivingTime, dailyJourneyTime, breakTime, lastLogTime, journeyEndTime]);

  const logActivity = async (newStatus) => {
    const now = new Date();
    if (lastLogTime && status !== 'Fora de Serviço' && status !== 'Descansando') {
      const duration = (now - lastLogTime) / 1000;
      const logEntry = {
        date: lastLogTime.toLocaleDateString('pt-BR'),
        startTime: lastLogTime.toLocaleTimeString('pt-BR'),
        endTime: now.toLocaleTimeString('pt-BR'),
        duration: formatTime(Math.round(duration)),
        activity: status,
      };

      try {
        const existingLogs = await AsyncStorage.getItem('historyLogs');
        const logs = existingLogs ? JSON.parse(existingLogs) : [];
        logs.push(logEntry);
        await AsyncStorage.setItem('historyLogs', JSON.stringify(logs));
      } catch (error) {
        console.error("Failed to save log", error);
      }
    }
    setLastLogTime(now);
    setStatus(newStatus);
  };

  useEffect(() => {
    if (status === 'Dirigindo' || status === 'Em Pausa') {
      intervalRef.current = setInterval(() => {
        if (status === 'Dirigindo') {
          setContinuousDrivingTime(prev => prev > 0 ? prev - 1 : 0);
          setDailyJourneyTime(prev => prev + 1);
        } else if (status === 'Em Pausa') {
          setBreakTime(prev => prev + 1);
          setDailyJourneyTime(prev => prev + 1);
        }
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }

    return () => clearInterval(intervalRef.current);
  }, [status]);

  useEffect(() => {
    if (breakTime >= REQUIRED_BREAK_SECONDS) {
      setContinuousDrivingTime(DRIVING_LIMIT_SECONDS);
      if (!alertShown.break) {
        Alert.alert("Pausa Concluída", "Pausa de 30 minutos concluída. Você já pode voltar a dirigir.");
        setAlertShown(prev => ({ ...prev, break: true }));
      }
    }
  }, [breakTime]);

  useEffect(() => {
    if (continuousDrivingTime <= DRIVING_WARNING_SECONDS && !alertShown.driving) {
      Alert.alert("Atenção", "Você deve fazer uma pausa obrigatória de 30 minutos em breve.");
      setAlertShown(prev => ({ ...prev, driving: true }));
    }

    if (continuousDrivingTime <= 0) {
        Alert.alert("Limite Excedido", "Você excedeu o limite de direção contínua. Pare imediatamente.");
        logActivity('Em Pausa');
    }
  }, [continuousDrivingTime]);

  const handleStatusChange = () => {
    let newStatus = status;
    switch (status) {
      case 'Fora de Serviço':
      case 'Descansando':
        if (journeyEndTime) {
          const now = new Date();
          const restTime = (now - journeyEndTime) / 1000;
          if (restTime < INTER_JOURNEY_REST_SECONDS) {
            const remainingRest = INTER_JOURNEY_REST_SECONDS - restTime;
            Alert.alert("Descanso Incompleto", `Você ainda precisa descansar por ${formatTime(remainingRest)}.`);
            return;
          }
        }
        newStatus = 'Dirigindo';
        setDailyJourneyTime(0);
        setBreakTime(0);
        setContinuousDrivingTime(DRIVING_LIMIT_SECONDS);
        setAlertShown({ driving: false, break: false });
        break;
      case 'Dirigindo':
        newStatus = 'Em Pausa';
        setAlertShown(prev => ({ ...prev, break: false }));
        break;
      case 'Em Pausa':
        if (continuousDrivingTime <= 0 && breakTime < REQUIRED_BREAK_SECONDS) {
            Alert.alert("Ação Bloqueada", `Você precisa completar a pausa de ${formatTime(REQUIRED_BREAK_SECONDS)}.`);
            return;
        }
        newStatus = 'Dirigindo';
        setAlertShown(prev => ({ ...prev, driving: false }));
        setBreakTime(0);
        break;
    }
    logActivity(newStatus);
  };

  const handleEndJourney = () => {
    logActivity('Descansando');
    setJourneyEndTime(new Date());
  };

  const getButtonText = () => {
    switch (status) {
      case 'Fora de Serviço': return 'Iniciar Jornada';
      case 'Dirigindo': return 'Fazer Pausa';
      case 'Em Pausa': return 'Continuar Dirigindo';
      case 'Descansando': return 'Iniciar Jornada';
      default: return '...';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'Dirigindo': return styles.driving;
      case 'Em Pausa': return styles.onBreak;
      default: return styles.default;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Diário de Bordo Digital</Text>
      </View>

      <View style={styles.statusContainer}>
        <Text style={styles.statusLabel}>Status Atual:</Text>
        <Text style={[styles.statusText, getStatusColor()]}>{status}</Text>
      </View>

      <View style={styles.timersContainer}>
        <View style={styles.timerBox}>
          <Text style={styles.timerLabel}>Direção Contínua</Text>
          <Text style={[styles.timerText, styles.driving]}>{formatTime(continuousDrivingTime)}</Text>
        </View>
        <View style={styles.timerBox}>
          <Text style={styles.timerLabel}>Jornada Diária</Text>
          <Text style={styles.timerText}>{formatTime(dailyJourneyTime)}</Text>
        </View>
        <View style={styles.timerBox}>
          <Text style={styles.timerLabel}>Tempo de Pausa</Text>
          <Text style={[styles.timerText, styles.onBreak]}>{formatTime(breakTime)}</Text>
        </View>
      </View>

      <TouchableOpacity onPress={handleStatusChange} style={styles.actionButton}>
        <Text style={styles.actionButtonText}>{getButtonText()}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={handleEndJourney} style={styles.endDayButton}>
        <Text style={styles.endDayButtonText}>Encerrar Jornada</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
  },
  header: {
    width: '100%',
    padding: 20,
    backgroundColor: '#004d40',
    alignItems: 'center',
  },
  headerText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
  },
  statusContainer: {
    marginVertical: 30,
    alignItems: 'center',
  },
  statusLabel: {
    fontSize: 18,
    color: '#333',
  },
  statusText: {
    fontSize: 28,
    fontWeight: 'bold',
    marginTop: 10,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    overflow: 'hidden',
  },
  timersContainer: {
    width: '90%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 40,
  },
  timerBox: {
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#fff',
    borderRadius: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    width: '30%',
  },
  timerLabel: {
    fontSize: 16,
    color: '#555',
    textAlign: 'center',
  },
  timerText: {
    fontSize: 22,
    fontWeight: 'bold',
    marginTop: 5,
  },
  actionButton: {
    backgroundColor: '#00796b',
    paddingVertical: 20,
    paddingHorizontal: 40,
    borderRadius: 50,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  endDayButton: {
    marginTop: 20,
    backgroundColor: '#c62828',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  endDayButtonText: {
    color: '#fff',
    fontSize: 16,
  },
  driving: {
    backgroundColor: '#e8f5e9',
    color: '#2e7d32',
  },
  onBreak: {
    backgroundColor: '#fff3e0',
    color: '#ef6c00',
  },
  default: {
    backgroundColor: '#e0e0e0',
    color: '#333',
  },
});