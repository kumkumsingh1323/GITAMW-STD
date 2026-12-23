import { useState, useEffect, useRef, useCallback } from 'react';
import {
  collection, query, where, onSnapshot,
  addDoc, serverTimestamp, doc, setDoc, getDoc,
  getDocs, updateDoc, increment
} from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuth } from '../../auth/AuthContext';
import './Messages.css';

// ─── Helpers ────────────────────────────────────────────────────────────────
function getConversationId(uid1, uid2) {
  return [uid1, uid2].sort().join('_');
}

function formatTime(ts) {
  if (!ts) return '';
  const date = ts.toDate ? ts.toDate() : new Date(ts);
  const now = new Date();
  const diff = now - date;
  if (diff < 60000) return 'Just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// ─── Browser Notification helper ─────────────────────────────────────────────
async function requestNotificationPermission() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

function showBrowserNotification(senderName, text) {
  if (Notification.permission !== 'granted') return;
  if (document.visibilityState === 'visible') return; // only when tab is hidden
  new Notification(`💬 New message from ${senderName}`, {
    body: text.length > 80 ? text.slice(0, 80) + '…' : text,
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: `msg-${senderName}`,
    renotify: true,
  });
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function Messages() {
  const { user } = useAuth();

  // Conversations list
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null); // { convId, otherUser }
  const [messages, setMessages] = useState([]);

  // New message / search
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [allUsers, setAllUsers] = useState([]);   // preloaded for instant search
  const [searching, setSearching] = useState(false);

  // Message input
  const [msgText, setMsgText] = useState('');
  const [sending, setSending] = useState(false);

  // Mobile view toggle
  const [mobileView, setMobileView] = useState('list'); // 'list' | 'chat'

  // In-app toast notification
  const [toast, setToast] = useState(null); // { senderName, text }
  const [notifGranted, setNotifGranted] = useState(Notification?.permission === 'granted');

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const prevMsgCountRef = useRef(0);

  // Track whether the other person has read our messages
  // 0 = they've read (show ✓✓ blue), >0 = unread (show ✓ grey)
  const [otherUnread, setOtherUnread] = useState(0);

  // ── Request Notification Permission ────────────────────────────────────────
  useEffect(() => {
    if (user?.uid) {
      requestNotificationPermission();
    }
  }, [user?.uid]);

  const prevConvUnreadRef = useRef({});

  useEffect(() => {
    if (!user?.uid) return;

    const convRef = collection(db, 'conversations');
    const q = query(convRef, where('participants', 'array-contains', user.uid));

    const unsub = onSnapshot(q, (snap) => {
      // Use a regular (non-async) callback — run async work separately
      const fetchProfiles = async () => {
        const convList = await Promise.all(
          snap.docs.map(async (d) => {
            const data = d.data();
            const otherId = data.participants.find((p) => p !== user.uid);
            let otherUser = { uid: otherId, name: 'Unknown', avatar: '?', role: '', email: '', department: '' };
            try {
              const uDoc = await getDoc(doc(db, 'users', otherId));
              if (uDoc.exists()) otherUser = { uid: otherId, ...uDoc.data() };
            } catch (err) {
              console.warn('Could not load user profile:', err.message);
            }
            return {
              convId: d.id,
              otherUser,
              lastMessage: data.lastMessage || '',
              lastMessageTime: data.lastMessageTime || null,
              unreadCount: data.unreadBy?.[user.uid] || 0,
            };
          })
        );
        // Sort newest first (in JS, not Firestore — avoids index requirement)
        convList.sort((a, b) => {
          const ta = a.lastMessageTime?.toMillis?.() || 0;
          const tb = b.lastMessageTime?.toMillis?.() || 0;
          return tb - ta;
        });

        // Show in-app toast if a new unread message arrived in a non-active conversation
        convList.forEach((conv) => {
          const prev = prevConvUnreadRef.current[conv.convId] ?? conv.unreadCount;
          if (conv.unreadCount > prev && conv.convId !== activeConv?.convId) {
            setToast({ senderName: conv.otherUser.name, text: conv.lastMessage });
            setTimeout(() => setToast(null), 5000);
          }
        });
        prevConvUnreadRef.current = Object.fromEntries(convList.map((c) => [c.convId, c.unreadCount]));
        setConversations(convList);
      };
      fetchProfiles().catch(console.error);
    }, (err) => {
      console.error('Conversations listener error:', err);
    });

    return () => unsub();
  }, [user?.uid, activeConv?.convId]);

  useEffect(() => {
    if (!activeConv) { setMessages([]); return; }

    // Reset message count ref when switching conversations
    prevMsgCountRef.current = 0;

    // Query WITHOUT orderBy to avoid missing Firestore composite index.
    // We sort the results in JS instead.
    const msgsRef = collection(db, 'conversations', activeConv.convId, 'messages');
    const q = query(msgsRef);

    const unsub = onSnapshot(q, (snap) => {
      const newMessages = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        // Sort by createdAt in JS (handles null serverTimestamp during pending write)
        .sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);
          const tb = b.createdAt?.toMillis?.() ?? (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : 0);
          return ta - tb;
        });

      const prevCount = prevMsgCountRef.current;
      prevMsgCountRef.current = newMessages.length;
      setMessages(newMessages);

      // Browser notification for new incoming messages only
      if (prevCount > 0 && newMessages.length > prevCount) {
        const lastMsg = newMessages[newMessages.length - 1];
        if (lastMsg.senderId !== user.uid) {
          showBrowserNotification(activeConv?.otherUser?.name || 'Someone', lastMsg.text);
        }
      }
    }, (err) => {
      console.error('Messages listener error:', err);
    });

    // Mark as read
    const convDocRef = doc(db, 'conversations', activeConv.convId);
    updateDoc(convDocRef, { [`unreadBy.${user.uid}`]: 0 }).catch(() => {});

    return () => unsub();
  }, [activeConv, user?.uid]);

  // ── Watch the other person's unread count for read receipts ────────────────
  // When they open the chat, their unreadBy resets to 0 → show ✓✓ blue
  useEffect(() => {
    if (!activeConv?.convId || !activeConv?.otherUser?.uid) return;
    const convDocRef = doc(db, 'conversations', activeConv.convId);
    const unsub = onSnapshot(convDocRef, (snap) => {
      if (snap.exists()) {
        const unreadByOther = snap.data()?.unreadBy?.[activeConv.otherUser.uid] ?? 0;
        setOtherUnread(unreadByOther);
      }
    });
    return () => unsub();
  }, [activeConv?.convId, activeConv?.otherUser?.uid]);

  // ── Message Drafts ───────────────────────────────────────────────────────
  useEffect(() => {
    if (activeConv?.convId && user?.uid) {
      const draft = localStorage.getItem(`draft_msg_${user.uid}_${activeConv.convId}`);
      setMsgText(draft || '');
    } else {
      setMsgText('');
    }
  }, [activeConv?.convId, user?.uid]);

  useEffect(() => {
    if (activeConv?.convId && user?.uid) {
      if (msgText) {
        localStorage.setItem(`draft_msg_${user.uid}_${activeConv.convId}`, msgText);
      } else {
        localStorage.removeItem(`draft_msg_${user.uid}_${activeConv.convId}`);
      }
    }
  }, [msgText, activeConv?.convId, user?.uid]);

  // ── Auto scroll ──────────────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Load all users when search panel opens ───────────────────────────────
  useEffect(() => {
    if (!showSearch || !user?.uid) return;
    if (allUsers.length > 0) return; // already loaded
    setSearching(true);
    getDocs(collection(db, 'users'))
      .then((snap) => {
        const list = snap.docs
          .map((d) => ({ uid: d.id, ...d.data() }))
          .filter((u) => u.uid !== user.uid)
          // Sort: faculty first, then admin, then students
          .sort((a, b) => {
            const order = { faculty: 0, admin: 1, student: 2 };
            return (order[a.role] ?? 3) - (order[b.role] ?? 3);
          });
        setAllUsers(list);
        setSearchResults(list);
      })
      .catch(() => {})
      .finally(() => setSearching(false));
  }, [showSearch, user?.uid, allUsers.length]);

  // ── Search users (local filter, instant) ──────────────────────────────────
  const handleSearch = useCallback((q) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults(allUsers);
      return;
    }
    const lower = q.toLowerCase();
    setSearchResults(
      allUsers.filter(
        (u) =>
          u.name?.toLowerCase().includes(lower) ||
          u.email?.toLowerCase().includes(lower) ||
          u.role?.toLowerCase().includes(lower) ||
          u.department?.toLowerCase().includes(lower)
      )
    );
  }, [allUsers]);

  // ── Open or create conversation ──────────────────────────────────────────
  const openConversation = async (otherUser) => {
    const convId = getConversationId(user.uid, otherUser.uid);
    const convRef = doc(db, 'conversations', convId);
    const convDoc = await getDoc(convRef);
    if (!convDoc.exists()) {
      await setDoc(convRef, {
        participants: [user.uid, otherUser.uid],
        lastMessage: '',
        lastMessageTime: serverTimestamp(),
        unreadBy: { [user.uid]: 0, [otherUser.uid]: 0 },
        createdAt: serverTimestamp(),
      });
    }
    setActiveConv({ convId, otherUser });
    setShowSearch(false);
    setSearchQuery('');
    setSearchResults([]);
    setMobileView('chat');
    setTimeout(() => inputRef.current?.focus(), 200);
  };

  const selectConversation = (conv) => {
    setActiveConv({ convId: conv.convId, otherUser: conv.otherUser });
    setMobileView('chat');
    setTimeout(() => inputRef.current?.focus(), 200);
  };

  // ── Send message ─────────────────────────────────────────────────────────
  const [sendError, setSendError] = useState('');

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!msgText.trim() || !activeConv || sending) return;
    const text = msgText.trim();
    setMsgText('');
    setSending(true);
    setSendError('');
    try {
      // 1. Add the message document
      const msgsRef = collection(db, 'conversations', activeConv.convId, 'messages');
      await addDoc(msgsRef, {
        text,
        senderId: user.uid,
        senderName: user.name || user.email || 'Me',
        senderAvatar: user.avatar || (user.name ? user.name.charAt(0).toUpperCase() : '?'),
        createdAt: serverTimestamp(),
      });
      // 2. Update conversation metadata safely using dot-notation (supports FieldValue transforms)
      const convRef = doc(db, 'conversations', activeConv.convId);
      await updateDoc(convRef, {
        lastMessage: text.length > 60 ? text.slice(0, 60) + '…' : text,
        lastMessageTime: serverTimestamp(),
        [`unreadBy.${activeConv.otherUser.uid}`]: increment(1),
        [`unreadBy.${user.uid}`]: 0,
      });
    } catch (err) {
      console.error('Send error:', err);
      setSendError('Failed to send. Check your connection or Firestore rules.');
      // Restore unsent text
      setMsgText(text);
    }
    setSending(false);
  };

  const totalUnread = conversations.reduce((s, c) => s + (c.unreadCount || 0), 0);

  // ─── Render ────────────────────────────────────────────────────────────
  return (
    <div className="msg-page">
      {/* ── In-app Toast Notification ── */}
      {toast && (
        <div className="msg-toast" onClick={() => setToast(null)}>
          <div className="msg-toast-avatar">💬</div>
          <div className="msg-toast-body">
            <span className="msg-toast-name">{toast.senderName}</span>
            <span className="msg-toast-text">{toast.text}</span>
          </div>
          <button className="msg-toast-close" onClick={() => setToast(null)}>✕</button>
        </div>
      )}

      {/* ── Header ── */}
      <div className="msg-header">
        <div className="msg-header-left">
          <span className="msg-header-icon">💬</span>
          <div>
            <h1 className="msg-title">Messages</h1>
            <p className="msg-subtitle">
              {totalUnread > 0 ? `${totalUnread} unread message${totalUnread > 1 ? 's' : ''}` : 'All caught up!'}
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {!notifGranted && (
            <button
              className="msg-notif-btn"
              title="Enable notifications"
              onClick={async () => {
                const granted = await requestNotificationPermission();
                setNotifGranted(granted);
              }}
            >
              🔔 <span>Enable Alerts</span>
            </button>
          )}
          <button
            className="msg-new-btn"
            onClick={() => {
              if (showSearch) {
                setShowSearch(false);
                setSearchQuery('');
                setSearchResults([]);
                setAllUsers([]);
              } else {
                setShowSearch(true);
              }
            }}
            title="New Message"
          >
            {showSearch ? '✕' : '👥'} <span>{showSearch ? 'Cancel' : 'New Message'}</span>
          </button>
        </div>
      </div>

      {/* ── New Conversation Search ── */}
      {showSearch && (
        <div className="msg-search-panel">
          <div className="msg-search-box">
            <span className="msg-search-icon">🔍</span>
            <input
              autoFocus
              type="text"
              placeholder="Search by name, email, or role…"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              className="msg-search-input"
            />
            {searchQuery && (
              <button className="msg-search-clear" onClick={() => handleSearch('')} title="Clear">
                ✕
              </button>
            )}
          </div>

          <div className="msg-search-results">
            {searching && <div className="msg-search-hint">Loading users…</div>}

            {!searching && searchResults.length === 0 && (
              <div className="msg-search-hint">No users found.</div>
            )}

            {!searching && !searchQuery && searchResults.length > 0 && (
              <div className="msg-search-section-label">All users — click to message</div>
            )}

            {/* Group by role when not filtering */}
            {!searchQuery
              ? ['faculty', 'admin', 'student'].map((roleGroup) => {
                  const group = searchResults.filter((u) => u.role === roleGroup);
                  if (!group.length) return null;
                  return (
                    <div key={roleGroup}>
                      <div className="msg-search-role-header">
                        {roleGroup === 'faculty' && '👩‍🏫 Faculty'}
                        {roleGroup === 'admin'   && '🛡️ Admin'}
                        {roleGroup === 'student' && '🎓 Students'}
                      </div>
                      {group.map((u) => (
                        <button
                          key={u.uid}
                          className="msg-search-result"
                          onClick={() => openConversation(u)}
                        >
                          <div className="msg-avatar" data-role={u.role}>
                            {u.avatar || u.name?.charAt(0) || '?'}
                          </div>
                          <div className="msg-search-info">
                            <div className="msg-search-name-row">
                              <span className="msg-search-name">{u.name}</span>
                              <span className={`msg-role-chip msg-role-chip--${u.role}`}>{u.role}</span>
                            </div>
                            <span className="msg-search-email">{u.email}</span>
                            {u.department && <span className="msg-search-dept">{u.department}</span>}
                          </div>
                        </button>
                      ))}
                    </div>
                  );
                })
              // Flat list when filtering
              : searchResults.map((u) => (
                  <button
                    key={u.uid}
                    className="msg-search-result"
                    onClick={() => openConversation(u)}
                  >
                    <div className="msg-avatar" data-role={u.role}>
                      {u.avatar || u.name?.charAt(0) || '?'}
                    </div>
                    <div className="msg-search-info">
                      <div className="msg-search-name-row">
                        <span className="msg-search-name">{u.name}</span>
                        <span className={`msg-role-chip msg-role-chip--${u.role}`}>{u.role}</span>
                      </div>
                      <span className="msg-search-email">{u.email}</span>
                      {u.department && <span className="msg-search-dept">{u.department}</span>}
                    </div>
                  </button>
                ))
            }
          </div>
        </div>
      )}

      {/* ── Main Layout ── */}
      <div className="msg-body">
        {/* Conversations Sidebar */}
        <div className={`msg-sidebar ${mobileView === 'chat' ? 'msg-sidebar--hidden' : ''}`}>
          {conversations.length === 0 ? (
            <div className="msg-empty-list">
              <span style={{fontSize:'2.5rem'}}>💬</span>
              <p>No conversations yet.</p>
              <span>Click "New Message" to start chatting.</span>
            </div>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.convId}
                className={`msg-conv-item ${activeConv?.convId === conv.convId ? 'msg-conv-item--active' : ''}`}
                onClick={() => selectConversation(conv)}
              >
                <div className="msg-avatar" data-role={conv.otherUser.role}>
                  {conv.otherUser.avatar || conv.otherUser.name?.charAt(0) || '?'}
                </div>
                <div className="msg-conv-info">
                  <div className="msg-conv-top">
                    <span className="msg-conv-name">{conv.otherUser.name}</span>
                    <span className="msg-conv-time">{formatTime(conv.lastMessageTime)}</span>
                  </div>
                  <div className="msg-conv-bottom">
                    <span className="msg-conv-preview">{conv.lastMessage || 'Start a conversation…'}</span>
                    {conv.unreadCount > 0 && (
                      <span className="msg-unread-badge">{conv.unreadCount}</span>
                    )}
                  </div>
                  <span className="msg-conv-role">{conv.otherUser.role} · {conv.otherUser.department}</span>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Chat Panel */}
        <div className={`msg-chat ${mobileView === 'list' && !activeConv ? 'msg-chat--empty' : ''} ${mobileView === 'list' ? 'msg-chat--mobile-hidden' : ''}`}>
          {!activeConv ? (
            <div className="msg-no-chat">
              <div className="msg-no-chat-icon" style={{fontSize:'3rem'}}>💬</div>
              <h3>Select a conversation</h3>
              <p>Choose an existing conversation or start a new one.</p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="msg-chat-header">
                <button className="msg-back-btn" onClick={() => setMobileView('list')}>
                  ‹
                </button>
                <div className="msg-avatar msg-avatar--lg" data-role={activeConv.otherUser.role}>
                  {activeConv.otherUser.avatar || activeConv.otherUser.name?.charAt(0) || '?'}
                </div>
                <div className="msg-chat-header-info">
                  <span className="msg-chat-name">{activeConv.otherUser.name}</span>
                  <span className="msg-chat-role">
                    {activeConv.otherUser.role}
                    {activeConv.otherUser.department ? ` · ${activeConv.otherUser.department}` : ''}
                  </span>
                  <span className="msg-chat-email">{activeConv.otherUser.email}</span>
                </div>
              </div>

              {/* Messages */}
              <div className="msg-messages">
                {messages.length === 0 && (
                  <div className="msg-start-hint">
                    <span>⏰</span>
                    <span>Send your first message to {activeConv.otherUser.name}!</span>
                  </div>
                )}
                {messages.map((m, i) => {
                  const isMine = m.senderId === user.uid;
                  const showAvatar = !isMine && (i === 0 || messages[i - 1].senderId !== m.senderId);
                  return (
                    <div
                      key={m.id}
                      className={`msg-bubble-wrap ${isMine ? 'msg-bubble-wrap--mine' : 'msg-bubble-wrap--theirs'}`}
                    >
                      {!isMine && (
                        <div className={`msg-avatar msg-avatar--sm ${showAvatar ? '' : 'msg-avatar--invisible'}`}
                          data-role={activeConv.otherUser.role}>
                          {m.senderAvatar || m.senderName?.charAt(0) || '?'}
                        </div>
                      )}
                      <div className="msg-bubble-col">
                        <div className={`msg-bubble ${isMine ? 'msg-bubble--mine' : 'msg-bubble--theirs'}`}>
                          {m.text}
                        </div>
                         <span className="msg-bubble-time">
                          {formatTime(m.createdAt)}
                          {isMine && (
                            otherUnread === 0
                              ? <span className="msg-read-tick msg-read-tick--read" title="Read">✓✓</span>
                              : <span className="msg-read-tick msg-read-tick--sent" title="Sent">✓</span>
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              {sendError && (
                <div style={{padding:'6px 14px',background:'#fef2f2',color:'#dc2626',fontSize:'0.8rem',borderTop:'1px solid #fecaca'}}>
                  ⚠️ {sendError}
                </div>
              )}
              <form className="msg-input-bar" onSubmit={sendMessage}>
                <input
                  ref={inputRef}
                  type="text"
                  className="msg-input"
                  placeholder={`Message ${activeConv.otherUser.name}…`}
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) sendMessage(e); }}
                  autoComplete="off"
                />
                <button
                  type="submit"
                  className={`msg-send-btn ${msgText.trim() ? 'msg-send-btn--active' : ''}`}
                  disabled={!msgText.trim() || sending}
                  title="Send message"
                >
                  {sending ? '…' : '➤'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
