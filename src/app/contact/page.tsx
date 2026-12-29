
'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft } from "lucide-react";
import Link from 'next/link';

export default function ContactPage() {

  return (
    <div className="bg-background text-foreground min-h-screen">
       <div className="absolute top-4 left-4">
        <Button
          variant="outline"
          asChild
          className="min-h-[44px] rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-0"
        >
            <Link href="/">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to App
            </Link>
        </Button>
      </div>
      <div className="container mx-auto px-4 pt-20 pb-12 md:py-24 flex items-center justify-center">
        <div className="w-full max-w-lg">
          <div className="space-y-6 text-center">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Get In Touch</h1>
            <p className="text-lg text-muted-foreground">
              Have questions about Demo Drive Hub or want to connect? Fill out the form and I will get back to you.
            </p>
          </div>
          <Card className="mt-8 bg-card p-6 md:p-8 shadow-lg border-none rounded-2xl">
            <CardContent className="p-0">
              <form action="mailto:hello@serranosignal.com" method="POST" encType="text/plain" className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <Label htmlFor="first-name" className="text-sm font-medium text-left block">
                      First Name
                    </Label>
                    <Input
                      type="text"
                      name="first-name"
                      id="first-name"
                      autoComplete="given-name"
                      className="min-h-[44px] focus-visible:ring-inset focus-visible:ring-offset-0"
                    />
                  </div>
                  <div>
                    <Label htmlFor="last-name" className="text-sm font-medium text-left block">
                      Last Name
                    </Label>
                    <Input
                      type="text"
                      name="last-name"
                      id="last-name"
                      autoComplete="family-name"
                      className="min-h-[44px] focus-visible:ring-inset focus-visible:ring-offset-0"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="email" className="text-sm font-medium text-left block">
                    Email
                  </Label>
                  <Input
                    type="email"
                    name="email"
                    id="email"
                    autoComplete="email"
                    className="min-h-[44px] focus-visible:ring-inset focus-visible:ring-offset-0"
                  />
                </div>
                <div>
                  <Label htmlFor="phone" className="text-sm font-medium text-left block">
                    Phone
                  </Label>
                  <Input
                    type="tel"
                    name="phone"
                    id="phone"
                    autoComplete="tel"
                    className="min-h-[44px] focus-visible:ring-inset focus-visible:ring-offset-0"
                  />
                </div>
                <div>
                  <Label htmlFor="message" className="text-sm font-medium text-left block">
                    Message
                  </Label>
                  <Textarea
                    name="message"
                    id="message"
                    rows={4}
                    className="focus-visible:ring-inset focus-visible:ring-offset-0"
                  />
                </div>
                <div>
                  <Button
                    type="submit"
                    className="min-h-[44px] w-full rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-foreground focus-visible:ring-offset-0"
                  >
                    Send
                  </Button>
                </div>
              </form>
              <p className="mt-6 text-center text-sm text-muted-foreground">
                Prefer email? Reach me directly at{' '}
                <a
                  href="mailto:hello@serranosignal.com"
                  className="inline-flex min-h-[44px] items-center rounded-md px-1 underline underline-offset-4 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-0"
                >
                  hello@serranosignal.com
                </a>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
