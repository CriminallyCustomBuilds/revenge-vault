(function(revenge){return (function(){"use strict";
// Stable Revenge / Vendetta compatibility API. Local UI demo only.
let unpatch = null;
const mountedButtons = new Set();

return {
  onLoad() {
    const { metro, patcher, ui } = vendetta;
    const React = metro?.common?.React;
    const RN = metro?.common?.ReactNative;
    const showToast = ui?.toasts?.showToast;
    if (!React?.createElement || !RN?.Button || typeof patcher?.after !== 'function' || typeof showToast !== 'function') {
      throw new Error('Gemini Integration: the required Revenge UI APIs are unavailable. Update Revenge before enabling this plugin.');
    }
    const target = metro.findByName?.('ChatInputGuardWrapper', false);
    if (typeof target?.default !== 'function') {
      throw new Error('Gemini Integration: ChatInputGuardWrapper is unavailable on this Discord version. Open a chat and try again; if it persists, this version is unsupported.');
    }
    function GeminiButton() {
      const [visible, setVisible] = React.useState(true);
      React.useEffect(() => {
        mountedButtons.add(setVisible);
        return () => mountedButtons.delete(setVisible);
      }, []);
      return visible ? React.createElement(RN.Button, {
        title: 'Gemini',
        accessibilityLabel: 'Trigger Gemini demo',
        onPress: () => showToast('Gemini integration triggered (demo only)'),
      }) : null;
    }
    unpatch = patcher.after('default', target, (_args, tree) => {
      let inserted = false;
      function insert(node) {
        if (Array.isArray(node)) return node.map(insert);
        if (!React.isValidElement(node)) return node;
        const children = node.props?.children;
        if (!inserted && (node.type === RN.View || node.type?.displayName === 'View') && Array.isArray(children)) {
          inserted = true;
          return React.cloneElement(node, {}, [
            React.createElement(GeminiButton, { key: 'vault-gemini-button' }),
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
};
})();
})(vendetta)