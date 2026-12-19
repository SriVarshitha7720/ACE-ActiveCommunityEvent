import React, { useState, useEffect, useContext, useCallback, memo } from 'react';
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import io from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from '../store/AuthContext';
import { COLORS } from '../theme/colors';
import { SOCKET_URL as DEFAULT_SOCKET_URL } from '../config';

const ChatMessageBubble = memo(({ item, isMine }) => (
  <View style={[styles.messageBubble, isMine ? styles.myBubble : styles.theirBubble]}>
    {!isMine && <Text style={styles.senderName}>{item.senderName}</Text>}
    <Text style={styles.messageText}>{item.text}</Text>
    <Text style={styles.timeText}>{item.timestamp}</Text>
  </View>
));

export default function ChatScreen({ route }) {
  const { user } = useContext(AuthContext);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [socket, setSocket] = useState(null);

  const roomName = route.params?.roomName || (user?.department ? `${user.department.replace(/\s+/g, '_')}_Department` : 'Global_Campus');

  useEffect(() => {
    let activeSocket;

    const initSocket = async () => {
      let targetSocketUrl = DEFAULT_SOCKET_URL;
      const customHost = await AsyncStorage.getItem('custom_api_host');
      if (customHost) {
        targetSocketUrl = customHost.replace('/api', '');
      }

      activeSocket = io(targetSocketUrl, {
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5
      });
      setSocket(activeSocket);

      activeSocket.emit('joinRoom', roomName);

      activeSocket.on('chatHistory', (history) => {
        setMessages(history);
      });

      activeSocket.on('receiveMessage', (message) => {
        setMessages((prev) => [...prev, message]);
      });
    };

    initSocket();

    return () => {
      if (activeSocket) activeSocket.disconnect();
    };
  }, [roomName]);

  const sendMessage = useCallback(() => {
    if (inputText.trim() && socket) {
      const msgData = {
        room: roomName,
        senderName: user?.name || 'Student',
        text: inputText,
        timestamp: new Date().toLocaleTimeString(),
      };
      
      socket.emit('sendMessage', msgData);
      setInputText('');
    }
  }, [inputText, socket, roomName, user?.name]);

  const renderMessage = useCallback(({ item }) => (
    <ChatMessageBubble item={item} isMine={item.senderName === user?.name} />
  ), [user?.name]);

  const keyExtractor = useCallback((item, index) => item._id || index.toString(), []);

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      style={styles.container}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 90}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{roomName.replace(/_/g, ' ')}</Text>
      </View>
      
      <FlatList
        data={messages}
        keyExtractor={keyExtractor}
        renderItem={renderMessage}
        contentContainerStyle={styles.chatList}
        initialNumToRender={15}
        maxToRenderPerBatch={12}
        windowSize={7}
      />

      <SafeAreaView edges={['bottom']} style={{ backgroundColor: COLORS.white }}>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            value={inputText}
            onChangeText={setInputText}
          />
          <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
            <Text style={styles.sendText}>Send</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#ECE5DD' },
  header: { padding: 15, backgroundColor: COLORS.white, borderBottomWidth: 1, borderColor: '#eee' },
  headerTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.darkNavy, textAlign: 'center' },
  chatList: { padding: 15 },
  messageBubble: { maxWidth: '80%', padding: 10, borderRadius: 8, marginBottom: 10 },
  myBubble: { alignSelf: 'flex-end', backgroundColor: '#DCF8C6' },
  theirBubble: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF', shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  senderName: { fontSize: 12, color: COLORS.primary, marginBottom: 4, fontWeight: 'bold' },
  messageText: { fontSize: 16, color: '#303030' },
  timeText: { fontSize: 10, color: COLORS.textLight, alignSelf: 'flex-end', marginTop: 4 },
  inputContainer: { flexDirection: 'row', padding: 10, backgroundColor: COLORS.white, borderTopWidth: 1, borderColor: '#eee' },
  input: { flex: 1, backgroundColor: COLORS.background, borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, marginRight: 10 },
  sendBtn: { backgroundColor: COLORS.secondary, borderRadius: 20, paddingHorizontal: 20, justifyContent: 'center' },
  sendText: { color: COLORS.white, fontWeight: 'bold' }
});
