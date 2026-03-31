/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Upload, FileText, MessageSquare, Send, Loader2, CheckCircle2, AlertCircle, X } from 'lucide-react';
import Markdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { summarizeDocument, askQuestion } from './services/geminiService';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfBase64, setPdfBase64] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === 'application/pdf') {
      processFile(selectedFile);
    } else if (selectedFile) {
      setError('Por favor, selecciona un archivo PDF válido.');
    }
  };

  const processFile = async (selectedFile: File) => {
    setFile(selectedFile);
    setError(null);
    setSummary(null);
    setChatMessages([]);
    setIsProcessing(true);

    try {
      const base64 = await fileToBase64(selectedFile);
      setPdfBase64(base64);
      const result = await summarizeDocument(base64, selectedFile.type);
      setSummary(result);
    } catch (err) {
      console.error(err);
      setError('Error al procesar el documento. Por favor, inténtalo de nuevo.');
    } finally {
      setIsProcessing(false);
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const handleSendQuestion = async () => {
    if (!currentQuestion.trim() || !pdfBase64 || !file || isAsking) return;

    const question = currentQuestion.trim();
    setCurrentQuestion('');
    setChatMessages(prev => [...prev, { role: 'user', content: question }]);
    setIsAsking(true);

    try {
      const answer = await askQuestion(pdfBase64, file.type, question);
      setChatMessages(prev => [...prev, { role: 'assistant', content: answer }]);
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [...prev, { role: 'assistant', content: 'Lo siento, hubo un error al responder tu pregunta.' }]);
    } finally {
      setIsAsking(false);
    }
  };

  const resetApp = () => {
    setFile(null);
    setPdfBase64(null);
    setSummary(null);
    setChatMessages([]);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans selection:bg-blue-100">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white">
              <FileText size={20} />
            </div>
            <h1 className="text-xl font-semibold tracking-tight">DocuSum</h1>
          </div>
          {file && (
            <button 
              onClick={resetApp}
              className="text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors flex items-center gap-1"
            >
              <X size={16} />
              Cerrar documento
            </button>
          )}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {!file ? (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto"
            >
              <div className="text-center mb-12">
                <h2 className="text-4xl font-light mb-4 text-gray-900">Asistente Técnico de Resumen</h2>
                <p className="text-gray-500 text-lg">Sube un PDF complejo y obtén un resumen estructurado en segundos.</p>
              </div>

              <div 
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedFile = e.dataTransfer.files[0];
                  if (droppedFile?.type === 'application/pdf') processFile(droppedFile);
                }}
                className="group relative border-2 border-dashed border-gray-300 rounded-3xl p-12 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-50/50 transition-all duration-300 bg-white shadow-sm"
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  accept=".pdf" 
                  className="hidden" 
                />
                <div className="flex flex-col items-center gap-4">
                  <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center text-blue-600 group-hover:scale-110 transition-transform duration-300">
                    <Upload size={32} />
                  </div>
                  <div>
                    <p className="text-lg font-medium text-gray-900">Haz clic para subir o arrastra un PDF</p>
                    <p className="text-sm text-gray-500 mt-1">Solo archivos PDF (máx. 20MB)</p>
                  </div>
                </div>
              </div>

              {error && (
                <div className="mt-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-700">
                  <AlertCircle size={20} />
                  <p className="text-sm font-medium">{error}</p>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div 
              key="content"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start"
            >
              {/* Left Column: Summary */}
              <div className="lg:col-span-2 space-y-6">
                <div className="bg-white rounded-[24px] shadow-sm border border-gray-200 overflow-hidden">
                  <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600">
                        <FileText size={20} />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 truncate max-w-[300px]">{file.name}</h3>
                        <p className="text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                      </div>
                    </div>
                    {isProcessing && (
                      <div className="flex items-center gap-2 text-blue-600 text-sm font-medium">
                        <Loader2 size={16} className="animate-spin" />
                        Analizando...
                      </div>
                    )}
                    {!isProcessing && summary && (
                      <div className="flex items-center gap-2 text-green-600 text-sm font-medium">
                        <CheckCircle2 size={16} />
                        Análisis completo
                      </div>
                    )}
                  </div>
                  
                  <div className="p-8 min-h-[400px]">
                    {isProcessing ? (
                      <div className="h-full flex flex-col items-center justify-center space-y-4 py-20">
                        <Loader2 size={48} className="text-blue-600 animate-spin" />
                        <div className="text-center">
                          <p className="text-lg font-medium text-gray-900">Procesando documento...</p>
                          <p className="text-sm text-gray-500">Identificando tipo de documento y extrayendo puntos clave.</p>
                        </div>
                      </div>
                    ) : summary ? (
                      <div className="prose prose-blue max-w-none prose-headings:font-semibold prose-headings:tracking-tight prose-p:text-gray-600 prose-li:text-gray-600">
                        <Markdown>{summary}</Markdown>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>

              {/* Right Column: Chat */}
              <div className="lg:col-span-1 sticky top-24">
                <div className="bg-white rounded-[24px] shadow-sm border border-gray-200 flex flex-col h-[calc(100vh-140px)]">
                  <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2 bg-gray-50/50">
                    <MessageSquare size={18} className="text-blue-600" />
                    <h3 className="font-semibold text-gray-900">Preguntas específicas</h3>
                  </div>

                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {chatMessages.length === 0 && !isProcessing && (
                      <div className="text-center py-10 space-y-2">
                        <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 mx-auto">
                          <MessageSquare size={24} />
                        </div>
                        <p className="text-sm text-gray-500 px-4">¿Tienes alguna duda sobre el documento? Pregúntame aquí.</p>
                      </div>
                    )}
                    
                    {chatMessages.map((msg, idx) => (
                      <div 
                        key={idx} 
                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[85%] p-3 rounded-2xl text-sm ${
                          msg.role === 'user' 
                            ? 'bg-blue-600 text-white rounded-tr-none' 
                            : 'bg-gray-100 text-gray-800 rounded-tl-none'
                        }`}>
                          {msg.content}
                        </div>
                      </div>
                    ))}
                    {isAsking && (
                      <div className="flex justify-start">
                        <div className="bg-gray-100 p-3 rounded-2xl rounded-tl-none">
                          <Loader2 size={16} className="text-gray-400 animate-spin" />
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  <div className="p-4 border-t border-gray-100">
                    <div className="relative">
                      <input 
                        type="text" 
                        value={currentQuestion}
                        onChange={(e) => setCurrentQuestion(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendQuestion()}
                        placeholder="Escribe tu pregunta..."
                        disabled={!summary || isAsking}
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 pl-4 pr-12 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:opacity-50 transition-all"
                      />
                      <button 
                        onClick={handleSendQuestion}
                        disabled={!currentQuestion.trim() || !summary || isAsking}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-blue-600 text-white rounded-lg flex items-center justify-center hover:bg-blue-700 disabled:opacity-50 disabled:hover:bg-blue-600 transition-colors"
                      >
                        <Send size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
