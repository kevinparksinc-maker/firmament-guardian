import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Compass, Home } from "lucide-react";
import { useLocation } from "wouter";

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <main className="flex min-h-[70vh] w-full items-center justify-center px-4 py-12 text-slate-100">
      <Card className="w-full max-w-lg border-white/10 bg-[#0c1222]/90 text-slate-100 shadow-2xl backdrop-blur-md">
        <CardContent className="pt-8 pb-8 text-center">
          <div className="mb-6 flex justify-center">
            <div className="relative rounded-full border border-amber-300/30 bg-amber-400/10 p-4">
              <AlertCircle className="h-10 w-10 text-amber-300" aria-hidden="true" />
            </div>
          </div>

          <h1 className="font-serif text-4xl font-bold text-white mb-2">404</h1>

          <h2 className="font-serif text-xl font-semibold text-cyan-200 mb-3">
            Chart Route Not Found
          </h2>

          <p className="text-sm text-slate-300 mb-8 leading-relaxed">
            This observatory coordinate does not exist or may have moved.
          </p>

          <div
            id="not-found-button-group"
            className="flex flex-col sm:flex-row gap-3 justify-center"
          >
            <Button
              type="button"
              onClick={() => setLocation("/")}
              className="bg-cyan-400 text-slate-950 hover:bg-cyan-300 px-6 py-2.5 rounded-xl font-semibold"
            >
              <Home className="w-4 h-4 mr-2" />
              Return Home
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation("/explore")}
              className="border-white/20 bg-white/5 text-slate-100 hover:bg-white/10 px-6 py-2.5 rounded-xl"
            >
              <Compass className="w-4 h-4 mr-2" />
              Explore Tools
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
