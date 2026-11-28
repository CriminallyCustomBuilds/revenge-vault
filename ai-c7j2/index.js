(function(revenge){return (function(){"use strict";
let unpatch = null;
const mountedButtons = new Set();

const DEFAULTS = {
  endpoint: 'http://127.0.0.1:8080/v1/chat/completions',
  model: 'local-model',
  apiKey: '',
  systemPrompt: 'You are a helpful assistant. Keep replies concise for Discord chat.',
  contextCount: '5',
  temperature: '0.7',
};

function splitMessage(text, maxLen = 2000) {
  const chunks = [];
  let remaining = text;
  while (remaining.length > maxLen) {
    let idx = remaining.lastIndexOf('\n', maxLen);
    if (idx <= 0) idx = remaining.lastIndexOf(' ', maxLen);
    if (idx <= 0) idx = maxLen;
    chunks.push(remaining.slice(0, idx).trim());
    remaining = remaining.slice(idx).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

function getServerConfig(storage) {
  const rawTemp = parseFloat(storage.temperature);
  const rawCount = parseInt(storage.contextCount, 10);

  return {
    endpoint: (storage.localEndpoint || DEFAULTS.endpoint).trim(),
    model: (storage.localModel || DEFAULTS.model).trim(),
    apiKey: (storage.localApiKey || DEFAULTS.apiKey).trim(),
    systemPrompt: (storage.systemPrompt ?? DEFAULTS.systemPrompt).trim(),
    contextCount: Number.isFinite(rawCount) && rawCount >= 0 ? rawCount : 5,
    temperature: Number.isFinite(rawTemp) && rawTemp >= 0 && rawTemp <= 2 ? rawTemp : 0.7,
  };
}

function createServerSettingsForm(React, RN, storage, showToast, onSaved) {
  const [endpoint, setEndpoint] = React.useState(storage.localEndpoint || DEFAULTS.endpoint);
  const [model, setModel] = React.useState(storage.localModel || DEFAULTS.model);
  const [apiKey, setApiKey] = React.useState(storage.localApiKey || DEFAULTS.apiKey);
  const [systemPrompt, setSystemPrompt] = React.useState(
    storage.systemPrompt ?? DEFAULTS.systemPrompt
  );
  const [contextCount, setContextCount] = React.useState(
    String(storage.contextCount ?? DEFAULTS.contextCount)
  );
  const [temperature, setTemperature] = React.useState(
    String(storage.temperature ?? DEFAULTS.temperature)
  );

  const inputStyle = {
    color: '#FFFFFF',
    backgroundColor: '#1E1F22',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  };

  const labelStyle = {
    color: '#B5BAC1',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 4,
  };

  const handleSave = () => {
    storage.localEndpoint = endpoint.trim() || DEFAULTS.endpoint;
    storage.localModel = model.trim() || DEFAULTS.model;
    storage.localApiKey = apiKey.trim();
    storage.systemPrompt = systemPrompt.trim();
    storage.contextCount = contextCount.trim() || DEFAULTS.contextCount;
    storage.temperature = temperature.trim() || DEFAULTS.temperature;
    showToast?.('Server settings saved.');
    onSaved?.();
  };

  const handleReset = () => {
    setEndpoint(DEFAULTS.endpoint);
    setModel(DEFAULTS.model);
    setApiKey(DEFAULTS.apiKey);
    setSystemPrompt(DEFAULTS.systemPrompt);
    setContextCount(DEFAULTS.contextCount);
    setTemperature(DEFAULTS.temperature);
  };

  const Container = RN.ScrollView || RN.View;

  return React.createElement(
    Container,
    { style: { maxHeight: 420 } },
    React.createElement(RN.Text, { style: labelStyle }, 'Endpoint URL'),
    React.createElement(RN.TextInput, {
      value: endpoint,
      onChangeText: setEndpoint,
      placeholder: DEFAULTS.endpoint,
      placeholderTextColor: '#949BA4',
      autoCapitalize: 'none',
      autoCorrect: false,
      style: inputStyle,
    }),
    React.createElement(RN.Text, { style: labelStyle }, 'Model Name'),
    React.createElement(RN.TextInput, {
      value: model,
      onChangeText: setModel,
      placeholder: DEFAULTS.model,
      placeholderTextColor: '#949BA4',
      autoCapitalize: 'none',
      autoCorrect: false,
      style: inputStyle,
    }),
    React.createElement(RN.Text, { style: labelStyle }, 'Bearer Token / API Key (optional)'),
    React.createElement(RN.TextInput, {
      value: apiKey,
      onChangeText: setApiKey,
      placeholder: 'Leave blank for local servers',
      placeholderTextColor: '#949BA4',
      secureTextEntry: true,
      autoCapitalize: 'none',
      autoCorrect: false,
      style: inputStyle,
    }),
    React.createElement(RN.Text, { style: labelStyle }, 'System Prompt'),
    React.createElement(RN.TextInput, {
      value: systemPrompt,
      onChangeText: setSystemPrompt,
      placeholder: DEFAULTS.systemPrompt,
      placeholderTextColor: '#949BA4',
      multiline: true,
      style: { ...inputStyle, minHeight: 60, textAlignVertical: 'top' },
    }),
    React.createElement(
      RN.View,
      { style: { flexDirection: 'row', justifyContent: 'space-between' } },
      React.createElement(
        RN.View,
        { style: { flex: 1, marginRight: 8 } },
        React.createElement(RN.Text, { style: labelStyle }, 'Context Messages'),
        React.createElement(RN.TextInput, {
          value: contextCount,
          onChangeText: setContextCount,
          keyboardType: 'numeric',
          placeholder: '5',
          placeholderTextColor: '#949BA4',
          style: inputStyle,
        })
      ),
      React.createElement(
        RN.View,
        { style: { flex: 1 } },
        React.createElement(RN.Text, { style: labelStyle }, 'Temperature'),
        React.createElement(RN.TextInput, {
          value: temperature,
          onChangeText: setTemperature,
          keyboardType: 'decimal-pad',
          placeholder: '0.7',
          placeholderTextColor: '#949BA4',
          style: inputStyle,
        })
      )
    ),
    React.createElement(
      RN.View,
      { style: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 } },
      React.createElement(
        RN.TouchableOpacity,
        {
          onPress: handleReset,
          style: { paddingHorizontal: 12, paddingVertical: 10 },
        },
        React.createElement(
          RN.Text,
          { style: { color: '#B5BAC1', fontWeight: '600' } },
          'Reset'
        )
      ),
      React.createElement(
        RN.TouchableOpacity,
        {
          onPress: handleSave,
          style: {
            backgroundColor: '#5865F2',
            borderRadius: 6,
            paddingHorizontal: 16,
            paddingVertical: 10,
          },
        },
        React.createElement(
          RN.Text,
          { style: { color: '#FFFFFF', fontWeight: 'bold' } },
          'Save Settings'
        )
      )
    )
  );
}

return {
  onLoad() {
    const { metro, patcher, ui, plugin } = vendetta;
    const React = metro?.common?.React;
    const RN = metro?.common?.ReactNative;
    const showToast = ui?.toasts?.showToast;
    const storage = (plugin && plugin.storage) || {};
    const messageStore = metro?.findByProps('getMessages', 'getMessage');
    const selectedChannelStore = metro?.findByProps(
      'getChannelId',
      'getCurrentlySelectedChannelId'
    );
    const messageActions = metro?.findByProps('sendMessage', 'receiveMessage');

    if (
      !React?.createElement ||
      !RN?.View ||
      !RN?.TouchableOpacity ||
      !RN?.Text ||
      !RN?.Modal ||
      !RN?.TextInput ||
      typeof patcher?.after !== 'function' ||
      !messageStore ||
      !selectedChannelStore ||
      typeof messageActions?.sendMessage !== 'function'
    ) {
      throw new Error('SimpleAI: Required APIs unavailable.');
    }

    const target = metro.findByName?.('ChatInputGuardWrapper', false);
    if (!target || typeof target.default !== 'function') {
      throw new Error('SimpleAI: ChatInputGuardWrapper is unavailable.');
    }

    function SimpleAIButton() {
      const [visible, setVisible] = React.useState(true);
      const [modalOpen, setModalOpen] = React.useState(false);
      const [showSettings, setShowSettings] = React.useState(false);
      const [promptText, setPromptText] = React.useState('');
      const [loading, setLoading] = React.useState(false);

      React.useEffect(() => {
        mountedButtons.add(setVisible);
        return () => mountedButtons.delete(setVisible);
      }, []);

      if (!visible) return null;

      const handleCancel = () => {
        if (loading) return;
        setModalOpen(false);
        setShowSettings(false);
        setPromptText('');
      };

      const handleSend = async () => {
        if (loading) return;

        const trimmed = promptText.trim();
        if (!trimmed) return;

        const channelId = selectedChannelStore.getChannelId?.();
        if (!channelId) {
          showToast?.('SimpleAI: No active channel.');
          return;
        }

        const config = getServerConfig(storage);
        setLoading(true);

        try {
          let lastMessages = '';
          if (config.contextCount > 0) {
            const messages = messageStore.getMessages(channelId);
            lastMessages = (messages?._array ?? [])
              .slice(-config.contextCount)
              .map((m) => m?.content)
              .filter(Boolean)
              .join('\n');
          }

          const fullPrompt = lastMessages
            ? `Recent chat messages:\n${lastMessages}\n\nUser prompt: ${trimmed}`
            : trimmed;

          const headers = { 'Content-Type': 'application/json' };
          if (config.apiKey) {
            headers.Authorization = `Bearer ${config.apiKey}`;
          }

          const chatMessages = [];
          if (config.systemPrompt) {
            chatMessages.push({ role: 'system', content: config.systemPrompt });
          }
          chatMessages.push({ role: 'user', content: fullPrompt });

          const res = await fetch(config.endpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              model: config.model,
              messages: chatMessages,
              temperature: config.temperature,
              stream: false,
            }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data?.error?.message || `HTTP ${res.status}`);
          }

          const reply = (
            data?.choices?.[0]?.message?.content ||
            data?.message?.content ||
            data?.response ||
            ''
          ).trim();

          if (!reply) {
            throw new Error('Empty response from local AI.');
          }

          for (const chunk of splitMessage(reply)) {
            await messageActions.sendMessage(channelId, { content: chunk });
          }

          setModalOpen(false);
          setPromptText('');
        } catch (err) {
          showToast?.(`SimpleAI error: ${err?.message || 'Could not reach server'}`);
        } finally {
          setLoading(false);
        }
      };

      return React.createElement(
        React.Fragment,
        null,
        React.createElement(
          RN.TouchableOpacity,
          {
            onPress: () => {
              setShowSettings(false);
              setModalOpen(true);
            },
            style: {
              width: 34,
              height: 34,
              borderRadius: 17,
              backgroundColor: '#5865F2',
              justifyContent: 'center',
              alignItems: 'center',
              alignSelf: 'center',
              marginHorizontal: 4,
              transform: [{ translateY: -6 }],
              elevation: 5,
            },
          },
          React.createElement(
            RN.Text,
            { style: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 11 } },
            'AI'
          )
        ),
        React.createElement(
          RN.Modal,
          {
            visible: modalOpen,
            transparent: true,
            animationType: 'fade',
            onRequestClose: handleCancel,
          },
          React.createElement(
            RN.View,
            {
              style: {
                flex: 1,
                backgroundColor: 'rgba(0, 0, 0, 0.6)',
                justifyContent: 'center',
                alignItems: 'center',
                padding: 20,
              },
            },
            React.createElement(
              RN.View,
              {
                style: {
                  width: '100%',
                  maxWidth: 360,
                  backgroundColor: '#2B2D31',
                  borderRadius: 12,
                  padding: 16,
                },
              },
              React.createElement(
                RN.View,
                {
                  style: {
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 12,
                  },
                },
                React.createElement(
                  RN.Text,
                  { style: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' } },
                  showSettings ? 'Server Settings' : 'Ask Local AI'
                ),
                React.createElement(
                  RN.TouchableOpacity,
                  {
                    onPress: () => !loading && setShowSettings((s) => !s),
                    style: {
                      paddingHorizontal: 10,
                      paddingVertical: 4,
                      backgroundColor: '#1E1F22',
                      borderRadius: 6,
                    },
                  },
                  React.createElement(
                    RN.Text,
                    { style: { color: '#B5BAC1', fontSize: 12, fontWeight: '600' } },
                    showSettings ? 'Back' : 'Settings'
                  )
                )
              ),
              showSettings
                ? createServerSettingsForm(React, RN, storage, showToast, () =>
                    setShowSettings(false)
                  )
                : React.createElement(
                    React.Fragment,
                    null,
                    React.createElement(RN.TextInput, {
                      value: promptText,
                      onChangeText: setPromptText,
                      placeholder: 'Enter your prompt...',
                      placeholderTextColor: '#949BA4',
                      multiline: true,
                      autoFocus: true,
                      editable: !loading,
                      style: {
                        color: '#FFFFFF',
                        backgroundColor: '#1E1F22',
                        borderRadius: 8,
                        padding: 10,
                        minHeight: 80,
                        textAlignVertical: 'top',
                        marginBottom: 12,
                      },
                    }),
                    React.createElement(
                      RN.View,
                      { style: { flexDirection: 'row', justifyContent: 'flex-end' } },
                      React.createElement(
                        RN.TouchableOpacity,
                        {
                          onPress: handleCancel,
                          disabled: loading,
                          style: {
                            paddingHorizontal: 14,
                            paddingVertical: 8,
                            marginRight: 8,
                          },
                        },
                        React.createElement(
                          RN.Text,
                          { style: { color: '#B5BAC1', fontWeight: '600' } },
                          'Cancel'
                        )
                      ),
                      React.createElement(
                        RN.TouchableOpacity,
                        {
                          onPress: handleSend,
                          disabled: loading,
                          style: {
                            paddingHorizontal: 14,
                            paddingVertical: 8,
                            backgroundColor: loading ? '#4752C4' : '#5865F2',
                            borderRadius: 6,
                          },
                        },
                        React.createElement(
                          RN.Text,
                          { style: { color: '#FFFFFF', fontWeight: '600' } },
                          loading ? 'Thinking...' : 'Send'
                        )
                      )
                    )
                  )
            )
          )
        )
      );
    }

    const isViewNode = (node) =>
      node.type === RN.View ||
      node.type === 'RCTView' ||
      node.type?.displayName === 'View' ||
      node.type?.render?.displayName === 'View';

    unpatch = patcher.after('default', target, (_args, tree) => {
      let inserted = false;

      function insert(node) {
        if (Array.isArray(node)) return node.map(insert);
        if (!React.isValidElement(node)) return node;

        const children = node.props?.children;
        if (!inserted && isViewNode(node) && Array.isArray(children)) {
          inserted = true;
          return React.cloneElement(node, {}, [
            React.createElement(SimpleAIButton, { key: 'ai-assist-button' }),
            ...children,
          ]);
        }

        if (children == null) return node;
        return React.cloneElement(node, {}, insert(children));
      }

      return insert(tree);
    });
  },

  onUnload() {
    unpatch?.();
    unpatch = null;
    for (const setVisible of mountedButtons) setVisible(false);
    mountedButtons.clear();
  },

  settings() {
    const { metro, ui, plugin } = vendetta;
    const React = metro?.common?.React;
    const RN = metro?.common?.ReactNative;
    const storage = (plugin && plugin.storage) || {};

    return React.createElement(
      RN.View,
      { style: { padding: 16 } },
      createServerSettingsForm(React, RN, storage, ui?.toasts?.showToast)
    );
  },
};

})();
})(vendetta)