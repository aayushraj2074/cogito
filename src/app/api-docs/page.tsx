import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { BookOpen } from "lucide-react";

const CodeBlock = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <pre className={`bg-gray-800 text-white p-4 rounded-md overflow-x-auto text-sm ${className}`}>
    <code>{children}</code>
  </pre>
);

const Endpoint = ({ method, path, description, auth, children }: { method: 'POST' | 'GET' | 'PUT' | 'DELETE', path: string, description: string, auth: boolean, children: React.ReactNode }) => {
  const methodColor = {
    'GET': 'bg-sky-500',
    'POST': 'bg-green-500',
    'PUT': 'bg-yellow-500',
    'DELETE': 'bg-red-500',
  }[method];

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <div className="flex items-center gap-4">
                    <Badge className={`${methodColor} text-white`}>{method}</Badge>
                    <CardTitle className="font-mono text-xl">{path}</CardTitle>
                </div>
                <CardDescription className="mt-2">{description}</CardDescription>
            </div>
            {auth && <Badge variant="outline">Auth Required</Badge>}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {children}
      </CardContent>
    </Card>
  )
}

export default function ApiDocsPage() {
  return (
    <div className="bg-background min-h-screen">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 items-center">
            <Link href="/" className="flex items-center gap-2">
                <BookOpen className="h-6 w-6 text-primary" />
                <span className="font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Cogito API
                </span>
            </Link>
        </div>
      </header>
      <main className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto space-y-12">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">API Documentation</h1>
            <p className="mt-4 text-lg text-muted-foreground">
              Welcome to the Cogito API. Here you can find all the information you need to interact with the data layer.
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Authentication</CardTitle>
              <CardDescription>
                The API uses JWT (JSON Web Tokens) for authentication. After a successful login or registration,
                a token is set as an `httpOnly` cookie named `token`. This cookie is automatically sent with
                subsequent requests to protected endpoints.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                The JWT is signed with HS256 and its payload contains `sub` (user ID), `iat` (issued at), and `exp` (expiration) claims.
                Because the cookie is `httpOnly`, it cannot be accessed by client-side JavaScript, which helps prevent XSS attacks.
              </p>
              <div className="mt-4">
                <p className="font-semibold">Trying it out:</p>
                <p className="text-sm text-muted-foreground">To use the protected endpoints below, you must first authenticate via the <Link href="/auth/login" className="text-primary underline">login page</Link>. After logging in, you can use your browser's developer tools or a tool like `curl` (while copying the cookie from your browser) to make requests.</p>
              </div>
            </CardContent>
          </Card>
          
          <div className="space-y-8">
            <h2 className="text-3xl font-bold tracking-tight border-b pb-2">Auth Endpoints</h2>
            
            <Endpoint method="POST" path="/api/auth/register" description="Create a new user account." auth={false}>
              <h3 className="font-semibold">Request Body</h3>
              <CodeBlock>{`{
  "email": "user@example.com",
  "password": "yourstrongpassword"
}`}</CodeBlock>
              <h3 className="font-semibold">Responses</h3>
              <div className="text-sm"><Badge variant="secondary">201 Created</Badge> - Success. Returns user object without password hash.</div>
              <CodeBlock>{`{
  "user": {
    "id": "171...",
    "email": "user@example.com"
  }
}`}</CodeBlock>
              <div className="text-sm"><Badge variant="destructive">409 Conflict</Badge> - User with this email already exists.</div>
              <div className="text-sm"><Badge variant="destructive">422 Unprocessable Entity</Badge> - Invalid input.</div>
            </Endpoint>
            
            <Endpoint method="POST" path="/api/auth/login" description="Authenticate and receive a JWT cookie." auth={false}>
              <h3 className="font-semibold">Example `curl`</h3>
              <CodeBlock>{"curl -X POST -H \"Content-Type: application/json\" -d '{\"email\":\"user@example.com\",\"password\":\"yourpassword\"}' http://localhost:3000/api/auth/login"}</CodeBlock>
              <h3 className="font-semibold">Responses</h3>
              <div className="text-sm"><Badge variant="secondary">200 OK</Badge> - Success. Sets `token` cookie and returns user object.</div>
              <div className="text-sm"><Badge variant="destructive">401 Unauthorized</Badge> - Invalid credentials.</div>
            </Endpoint>

            <Endpoint method="POST" path="/api/auth/logout" description="Log out and clear the auth cookie." auth={false}>
                 <h3 className="font-semibold">Responses</h3>
                 <div className="text-sm"><Badge variant="secondary">200 OK</Badge> - Success. Clears the `token` cookie.</div>
            </Endpoint>

             <Endpoint method="GET" path="/api/auth/me" description="Get the profile of the currently logged-in user." auth={true}>
                 <h3 className="font-semibold">Responses</h3>
                 <div className="text-sm"><Badge variant="secondary">200 OK</Badge> - Success. Returns user object.</div>
                 <div className="text-sm"><Badge variant="destructive">401 Unauthorized</Badge> - Not authenticated.</div>
            </Endpoint>
          </div>

          <div className="space-y-8">
            <h2 className="text-3xl font-bold tracking-tight border-b pb-2">Entries Endpoints</h2>
            
            <Endpoint method="GET" path="/api/entries" description="List all entries for the authenticated user." auth={true}>
                <h3 className="font-semibold">Response Body (Array of Entries)</h3>
                <CodeBlock>{`[
  {
    "id": "1",
    "userId": "user-123",
    "title": "My First Entry",
    "content": "This is the start of something great.",
    "mood": 8,
    "tags": ["journal", "thoughts"],
    "createdAt": "2023-10-27T10:00:00Z",
    "updatedAt": "2023-10-27T10:00:00Z"
  }
]`}</CodeBlock>
            </Endpoint>
            
            <Endpoint method="POST" path="/api/entries" description="Create a new diary entry." auth={true}>
                <h3 className="font-semibold">Request Body</h3>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Field</TableHead><TableHead>Type</TableHead><TableHead>Description</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        <TableRow><TableCell>title</TableCell><TableCell>string</TableCell><TableCell>Optional. Defaults to "Untitled".</TableCell></TableRow>
                        <TableRow><TableCell>content</TableCell><TableCell>string</TableCell><TableCell>Required. The body of the entry.</TableCell></TableRow>
                        <TableRow><TableCell>mood</TableCell><TableCell>number</TableCell><TableCell>Optional. An integer from 1-10. Defaults to 5.</TableCell></TableRow>
                        <TableRow><TableCell>tags</TableCell><TableCell>string[]</TableCell><TableCell>Optional. An array of tags. Defaults to [].</TableCell></TableRow>
                    </TableBody>
                </Table>
                <h3 className="font-semibold">Responses</h3>
                <div className="text-sm"><Badge variant="secondary">201 Created</Badge> - Returns the newly created entry object.</div>
            </Endpoint>

            <Endpoint method="GET" path="/api/entries/:id" description="Retrieve a single entry by its ID." auth={true} />
            
            <Endpoint method="PUT" path="/api/entries/:id" description="Update an existing entry. All fields are optional." auth={true}>
                <h3 className="font-semibold">Request Body (Example)</h3>
                <CodeBlock>{`{
  "content": "An updated thought.",
  "mood": 7
}`}</CodeBlock>
                <h3 className="font-semibold">Responses</h3>
                <div className="text-sm"><Badge variant="secondary">200 OK</Badge> - Returns the fully updated entry object.</div>
            </Endpoint>
            
            <Endpoint method="DELETE" path="/api/entries/:id" description="Delete an entry by its ID." auth={true}>
                 <h3 className="font-semibold">Responses</h3>
                 <div className="text-sm"><Badge variant="secondary">204 No Content</Badge> - Success. No response body.</div>
            </Endpoint>
          </div>
        </div>
      </main>
    </div>
  );
}
