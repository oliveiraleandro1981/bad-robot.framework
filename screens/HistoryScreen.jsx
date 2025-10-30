import React, { useState } from 'react';
import { StyleSheet, Text, View, SafeAreaView, FlatList } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';

export default function HistoryScreen() {
  const [logs, setLogs] = useState([]);

  const loadLogs = async () => {
    try {
      const storedLogs = await AsyncStorage.getItem('historyLogs');
      if (storedLogs) {
        const parsedLogs = JSON.parse(storedLogs);

        // Filter logs for the last 7 days
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const filteredLogs = parsedLogs.filter(log => {
          const logDateParts = log.date.split('/');
          const logDate = new Date(`${logDateParts[2]}-${logDateParts[1]}-${logDateParts[0]}`);
          return logDate >= sevenDaysAgo;
        });

        setLogs(filteredLogs.reverse());
      }
    } catch (error) {
      console.error("Failed to load logs", error);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadLogs();
    }, [])
  );

  const renderItem = ({ item }) => (
    <View style={styles.logItem}>
      <Text style={styles.logText}><Text style={styles.logLabel}>Data:</Text> {item.date}</Text>
      <Text style={styles.logText}><Text style={styles.logLabel}>Início:</Text> {item.startTime}</Text>
      <Text style={styles.logText}><Text style={styles.logLabel}>Fim:</Text> {item.endTime}</Text>
      <Text style={styles.logText}><Text style={styles.logLabel}>Duração:</Text> {item.duration}</Text>
      <Text style={styles.logText}><Text style={styles.logLabel}>Atividade:</Text> {item.activity}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Histórico de Jornada</Text>
      </View>
      <FlatList
        data={logs}
        renderItem={renderItem}
        keyExtractor={(item, index) => index.toString()}
        contentContainerStyle={styles.list}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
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
  list: {
    padding: 10,
  },
  logItem: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 5,
    marginBottom: 10,
    elevation: 2,
  },
  logText: {
    fontSize: 16,
    color: '#333',
  },
  logLabel: {
    fontWeight: 'bold',
  },
});
