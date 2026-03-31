"use client";

import { useState } from "react";
import { useSettingsStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Key, Moon, Sun, Volume2, VolumeX, Trash2 } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";

export default function SettingsPage() {
  const {
    apiKey,
    voiceEnabled,
    autoSave,
    setApiKey,
    toggleVoice,
    toggleAutoSave,
    clearAllData,
  } = useSettingsStore();

  const { theme, setTheme } = useTheme();
  const [tempApiKey, setTempApiKey] = useState(apiKey || "");

  const handleSaveApiKey = () => {
    console.log('Settings: Saving API key with length:', tempApiKey?.length || 0);
    console.log('Settings: API key starts with:', tempApiKey?.substring(0, 10) + '...');
    console.log('Settings: API key includes xai-:', tempApiKey?.startsWith('xai-'));
    setApiKey(tempApiKey);
    console.log('Settings: API key saved, current apiKey state:', apiKey);
  };

  const handleClearData = async () => {
    if (confirm("Are you sure you want to clear all chat data? This action cannot be undone.")) {
      await clearAllData();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-2xl mx-auto p-6">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        </div>

        <div className="space-y-6">
          {/* API Key */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                API Configuration
              </CardTitle>
              <CardDescription>
                Configure your xAI API key to enable chat functionality.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="api-key">xAI API Key</Label>
                <div className="flex gap-2">
                  <Input
                    id="api-key"
                    type="password"
                    placeholder="Enter your xAI API key"
                    value={tempApiKey}
                    onChange={(e) => setTempApiKey(e.target.value)}
                  />
                  <Button onClick={handleSaveApiKey} disabled={!tempApiKey.trim()}>
                    Save
                  </Button>
                </div>
                {apiKey && (
                  <div className="text-sm">
                    <span className="text-muted-foreground">Current key: </span>
                    <span className={`font-mono ${apiKey.startsWith('xai-') ? 'text-green-600' : 'text-red-600'}`}>
                      {apiKey.startsWith('xai-') ? 'Valid xAI key' : 'Invalid key format'}
                    </span>
                    <span className="text-muted-foreground ml-2">
                      (starts with: {apiKey.substring(0, 6)}...)
                    </span>
                  </div>
                )}
                <p className="text-sm text-muted-foreground">
                  Get your API key from{" "}
                  <a
                    href="https://console.x.ai"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    xAI Console
                  </a>
                  . Keys must start with "xai-".
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>
                Customize the look and feel of the application.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Theme</Label>
                  <p className="text-sm text-muted-foreground">
                    Choose your preferred color scheme
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant={theme === "light" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setTheme("light")}
                  >
                    <Sun className="h-4 w-4 mr-2" />
                    Light
                  </Button>
                  <Button
                    variant={theme === "dark" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setTheme("dark")}
                  >
                    <Moon className="h-4 w-4 mr-2" />
                    Dark
                  </Button>
                  <Button
                    variant={theme === "system" ? "default" : "outline"}
                    size="sm"
                    onClick={() => setTheme("system")}
                  >
                    System
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Features */}
          <Card>
            <CardHeader>
              <CardTitle>Features</CardTitle>
              <CardDescription>
                Enable or disable application features.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Voice Input/Output</Label>
                  <p className="text-sm text-muted-foreground">
                    Enable voice recording and text-to-speech
                  </p>
                </div>
                <Switch checked={voiceEnabled} onCheckedChange={toggleVoice} />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Auto-save Chats</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically save chat history locally
                  </p>
                </div>
                <Switch checked={autoSave} onCheckedChange={toggleAutoSave} />
              </div>
            </CardContent>
          </Card>

          {/* Data Management */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-destructive">
                <Trash2 className="h-5 w-5" />
                Data Management
              </CardTitle>
              <CardDescription>
                Manage your chat data and application storage.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Clear All Data</Label>
                    <p className="text-sm text-muted-foreground">
                      Delete all chats and settings
                    </p>
                  </div>
                  <Button variant="destructive" onClick={handleClearData}>
                    Clear Data
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* About */}
          <Card>
            <CardHeader>
              <CardTitle>About Alpha</CardTitle>
              <CardDescription>
                Information about this application.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-muted-foreground">
                <strong>Version:</strong> 0.1.0
              </p>
              <p className="text-sm text-muted-foreground">
                <strong>Built with:</strong> Next.js, React, TypeScript, Tailwind CSS
              </p>
              <p className="text-sm text-muted-foreground">
                <strong>AI Powered by:</strong> xAI Grok
              </p>
              <p className="text-sm text-muted-foreground">
                A personal chat application for interacting with Grok, xAI's helpful and maximally truthful AI.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}