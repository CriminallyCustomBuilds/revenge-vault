(function(revenge){return (function(){"use strict";
const { patcher, metro, ui } = vendetta; const { React } = metro.common; return { onLoad() { this.unpatch = patcher.after('getSendMessageButton', metro.findByProps('getSendMessageButton'), (_, ret) => { return React.createElement(ui.components.Button, { color: ui.components.Button.Colors.BRAND, size: ui.components.Button.Sizes.ICON, onClick: () => { ui.showToast('Gemini integration triggered'); }, children: 'Gemini' }, ret); }); }, onUnload() { this.unpatch?.(); } };
})();
})(vendetta)