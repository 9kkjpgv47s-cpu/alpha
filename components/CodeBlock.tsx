"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Copy, Play, Check } from "lucide-react";
import { CodeBlock as CodeBlockType } from "@/lib/store";

interface CodeBlockProps {
  codeBlock: CodeBlockType;
  onExecute?: (codeBlock: CodeBlockType) => void;
}

export function CodeBlock({ codeBlock, onExecute }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = async () => {
    await navigator.clipboard.writeText(codeBlock.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExecute = () => {
    if (onExecute) {
      onExecute(codeBlock);
    }
  };

  return (
    <Card className="my-2">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-mono">
            {codeBlock.language || 'code'}
          </CardTitle>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={copyToClipboard}
              className="h-6 px-2"
            >
              {copied ? (
                <Check className="h-3 w-3" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </Button>
            {onExecute && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleExecute}
                disabled={codeBlock.executed}
                className="h-6 px-2"
              >
                <Play className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <pre className="bg-muted p-3 rounded-md overflow-x-auto text-sm">
          <code>{codeBlock.code}</code>
        </pre>
        {codeBlock.output && (
          <div className="mt-2">
            <div className="text-xs text-muted-foreground mb-1">Output:</div>
            <pre className="bg-muted/50 p-2 rounded-md text-sm border">
              {codeBlock.output}
            </pre>
          </div>
        )}
      </CardContent>
    </Card>
  );
}