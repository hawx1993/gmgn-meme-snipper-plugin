import React, { useState } from 'react';

interface Props {
  onConfigured: () => void;
}

export function ApiKeySetup({ onConfigured }: Props) {
  const [apiKey, setApiKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showHow, setShowHow] = useState(false);

  const handleSave = async () => {
    if (!apiKey.trim()) {
      setError('请输入 API Key');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const { setGmgnApiKey } = await import('../../shared/gmgn');
      await setGmgnApiKey(apiKey.trim());
      onConfigured();
    } catch (err: any) {
      setError(err.message || '保存失败');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="api-key-setup">
      <input
        type="text"
        className="key-input"
        placeholder="输入 GMGN API Key"
        value={apiKey}
        onChange={(e) => setApiKey(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSave()}
      />
      <button className="save-btn" onClick={handleSave} disabled={saving}>
        {saving ? '保存中...' : '保存'}
      </button>
      {error && <div className="error-msg">{error}</div>}
      <button className="how-btn" onClick={() => setShowHow(!showHow)}>
        {showHow ? '收起' : '如何获取 GMGN API Key？'}
      </button>
      {showHow && (
        <div className="how-guide">
          <ol>
            <li>生成密钥对（在终端运行）：</li>
            <pre className="code-block">
              {`openssl genpkey -algorithm ed25519 -out /tmp/gmgn.pem && openssl pkey -in /tmp/gmgn.pem -pubout`}
            </pre>
            <li>复制公钥，粘贴到 <a href="https://gmgn.ai/ai" target="_blank" rel="noopener">gmgn.ai/ai</a> 的 API Key 创建表单</li>
            <li>将 GMGN 显示的 API Key 粘贴到上方输入框</li>
          </ol>
        </div>
      )}
      <style jsx>{`
        .api-key-setup {
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: 100%;
          max-width: 280px;
        }
        .key-input {
          padding: 8px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
          font-family: monospace;
          width: 100%;
          background: #ffffff;
          color: #111827;
          outline: none;
        }
        .key-input:focus { border-color: #4f46e5; }
        .save-btn {
          padding: 8px 16px;
          background: #4f46e5;
          color: #ffffff;
          border: none;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
          width: 100%;
          font-family: inherit;
        }
        .save-btn:hover:not(:disabled) { background: #4338ca; }
        .save-btn:disabled { opacity: 0.6; cursor: not-allowed; }
        .error-msg { font-size: 12px; color: #ef4444; }
        .how-btn {
          background: none;
          border: none;
          color: #4f46e5;
          font-size: 12px;
          cursor: pointer;
          padding: 0;
          text-align: left;
          font-family: inherit;
          text-decoration: underline;
        }
        .how-guide {
          background: #f9fafb;
          border: 1px solid #e5e7eb;
          border-radius: 6px;
          padding: 12px;
          text-align: left;
        }
        .how-guide ol {
          margin: 0;
          padding-left: 20px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .how-guide li { font-size: 12px; color: #374151; }
        .how-guide li:first-child { font-weight: 600; color: #111827; }
        .code-block {
          background: #1f2937;
          color: #e5e7eb;
          padding: 8px;
          border-radius: 4px;
          font-size: 11px;
          overflow-x: auto;
          margin: 4px 0;
          font-family: monospace;
          white-space: pre-wrap;
          word-break: break-all;
        }
        .how-guide a { color: #4f46e5; }
      `}</style>
    </div>
  );
}
