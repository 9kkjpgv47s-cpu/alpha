"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink, Search } from "lucide-react";
import { SearchResult } from "@/lib/store";

interface SearchResultsProps {
  results: SearchResult[];
  query: string;
}

export function SearchResults({ results, query }: SearchResultsProps) {
  if (!results || results.length === 0) {
    return null;
  }

  return (
    <Card className="my-2">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Search className="h-4 w-4" />
          Search Results for "{query}"
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0 space-y-2">
        {results.map((result, index) => (
          <div key={index} className="border rounded-lg p-3 hover:bg-muted/50 transition-colors">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h4 className="font-medium text-sm line-clamp-2 mb-1">
                  {result.title}
                </h4>
                <p className="text-xs text-muted-foreground line-clamp-3 mb-2">
                  {result.snippet}
                </p>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {result.source}
                  </span>
                  {result.url && result.url !== '#' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-xs"
                      onClick={() => window.open(result.url, '_blank')}
                    >
                      <ExternalLink className="h-3 w-3 mr-1" />
                      Visit
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}