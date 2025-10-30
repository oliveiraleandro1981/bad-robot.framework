import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TextInput, TouchableOpacity, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SettingsScreen() {
  const [driverName, setDriverName] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const name = await AsyncStorage.getItem('driverName');
        const plate = await AsyncStorage.getItem('vehiclePlate');
        if (name) setDriverName(name);
        if (plate) setVehiclePlate(plate);
      } catch (error) {
        console.error("Failed to load settings", error);
      }
    };
    loadSettings();
  }, []);

  const saveSettings = async () => {
    try {
      await AsyncStorage.setItem('driverName', driverName);
      await AsyncStorage.setItem('vehiclePlate', vehiclePlate);
      Alert.alert("Sucesso", "Configurações salvas.");
    } catch (error) {
      console.error("Failed to save settings", error);
      Alert.alert("Erro", "Não foi possível salvar as configurações.");
    }
  };

  const clearHistory = () => {
    Alert.alert(
      "Confirmar",
      "Tem certeza que deseja limpar todo o histórico de logs?",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Limpar", onPress: async () => {
          try {
            await AsyncStorage.removeItem('historyLogs');
            Alert.alert("Sucesso", "Histórico limpo.");
          } catch (error) {
            console.error("Failed to clear history", error);
            Alert.alert("Erro", "Não foi possível limpar o histórico.");
          }
        }},
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>Configurações</Text>
      </View>
      <View style={styles.content}>
        <TextInput
          style={styles.input}
          placeholder="Nome do Motorista"
          value={driverName}
          onChangeText={setDriverName}
        />
        <TextInput
          style={styles.input}
          placeholder="Placa do Veículo"
          value={vehiclePlate}
          onChangeText={setVehiclePlate}
        />
        <TouchableOpacity style={styles.button} onPress={saveSettings}>
          <Text style={styles.buttonText}>Salvar Configurações</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.button, styles.clearButton]} onPress={clearHistory}>
          <Text style={styles.buttonText}>Limpar Histórico</Text>
        </TouchableOpacity>
      </View>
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
  content: {
    flex: 1,
    padding: 20,
  },
  input: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 5,
    marginBottom: 15,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#00796b',
    padding: 15,
    borderRadius: 5,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  clearButton: {
    backgroundColor: '#c62828',
    marginTop: 20,
  },
});
