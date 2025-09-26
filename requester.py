#!/usr/bin/env python3

import urllib.request
import urllib.parse
import urllib.error
import json
import time
from typing import Dict, Any, Optional

def make_request(url: str, method: str = 'GET', headers: Optional[Dict[str, str]] = None) -> Dict[str, Any]:
    """
    Makes an HTTP/HTTPS request and returns a dictionary with the response

    Args:
        url: The URL to request
        method: HTTP method (GET, POST, etc.)
        headers: Additional request headers

    Returns:
        Dictionary containing statusCode, headers, and data
    """
    if headers is None:
        headers = {}

    # Default headers
    default_headers = {
        'User-Agent': 'Python API Requester',
        'Accept': 'application/json'
    }
    default_headers.update(headers)

    # Determine if it's HTTPS
    is_https = url.startswith('https://')
    print(f"isHttps: {is_https}")

    try:
        # Create request
        req = urllib.request.Request(url, method=method)

        # Add headers
        for key, value in default_headers.items():
            req.add_header(key, value)

        # Make request
        with urllib.request.urlopen(req) as response:
            # Read response data
            data = response.read().decode('utf-8')

            # Try to parse as JSON, fallback to raw string
            try:
                parsed_data = json.loads(data)
            except json.JSONDecodeError:
                parsed_data = data

            return {
                'statusCode': response.getcode(),
                'headers': dict(response.headers),
                'data': parsed_data
            }

    except urllib.error.URLError as e:
        raise Exception(f"Request failed: {e}")

def test_github_api():
    """
    Example 1: GitHub API - Get repositories for a user
    """
    print('📡 Making request to GitHub API for public repositories...')
    repos_url = 'https://api.github.com/users/octocat/repos'
    repos_response = make_request(repos_url)

    print(f"Status: {repos_response['statusCode']}")
    print('Response data (first 3 repositories):')

    if isinstance(repos_response['data'], list):
        first_three_repos = repos_response['data'][:3]
        for index, repo in enumerate(first_three_repos):
            print(f"  {index + 1}. {repo['name']} ({repo['full_name']})")
            print(f"     Description: {repo.get('description', 'No description')}")
            print(f"     Stars: {repo['stargazers_count']}, Language: {repo.get('language', 'N/A')}")

        # Get detailed information about the first repository
        if repos_response['data']:
            first_repo = repos_response['data'][0]
            print(f"\n🔍 Getting detailed information for repository: {first_repo['name']}")

            repo_detail_url = first_repo['url']
            repo_detail_response = make_request(repo_detail_url)

            print(f"Status: {repo_detail_response['statusCode']}")
            print('Detailed repository information:')
            data = repo_detail_response['data']
            print(f"  Name: {data['name']}")
            print(f"  Full Name: {data['full_name']}")
            print(f"  Description: {data.get('description', 'No description')}")
            print(f"  Created: {data['created_at']}")
            print(f"  Updated: {data['updated_at']}")
            print(f"  Size: {data['size']} KB")
            print(f"  Default Branch: {data['default_branch']}")
            print(f"  Open Issues: {data['open_issues_count']}")

def test_jsonplaceholder_api():
    """
    Example 2: JSONPlaceholder API - Get posts, then get a specific post
    """
    print('📡 Making request to JSONPlaceholder API for posts...')
    posts_url = 'https://jsonplaceholder.typicode.com/posts'
    posts_response = make_request(posts_url)

    print(f"Status: {posts_response['statusCode']}")
    print('Response data (first 5 posts):')

    if isinstance(posts_response['data'], list):
        first_five_posts = posts_response['data'][:5]
        for index, post in enumerate(first_five_posts):
            print(f"  {index + 1}. Post ID: {post['id']}")
            print(f"     Title: {post['title']}")
            print(f"     User ID: {post['userId']}")

        # Get detailed information about the first post
        if posts_response['data']:
            first_post = posts_response['data'][0]
            print(f"\n🔍 Getting detailed information for post ID: {first_post['id']}")

            post_detail_url = f"https://jsonplaceholder.typicode.com/posts/{first_post['id']}"
            post_detail_response = make_request(post_detail_url)

            print(f"Status: {post_detail_response['statusCode']}")
            print('Detailed post information:')
            data = post_detail_response['data']
            print(f"  ID: {data['id']}")
            print(f"  User ID: {data['userId']}")
            print(f"  Title: {data['title']}")
            print(f"  Body: {data['body'][:100]}...")

            # Get comments for this post
            print(f"\n💬 Getting comments for post ID: {first_post['id']}")
            comments_url = f"https://jsonplaceholder.typicode.com/posts/{first_post['id']}/comments"
            comments_response = make_request(comments_url)

            print(f"Status: {comments_response['statusCode']}")
            print(f"Number of comments: {len(comments_response['data'])}")
            if comments_response['data']:
                first_comment = comments_response['data'][0]
                print('First comment:')
                print(f"  Name: {first_comment['name']}")
                print(f"  Email: {first_comment['email']}")
                print(f"  Body: {first_comment['body'][:100]}...")

def test_echo_server():
    """
    Example 3: Echo Server - Test internal cluster communication
    Makes requests to the echoserver service in the echoserver namespace
    """
    print('📡 Making request to echo-server within Kubernetes cluster...')

    # Use the fully qualified service name for cross-namespace communication
    # echo_server_url = 'http://echoserver.echoserver.svc.cluster.local'
    echo_server_url = 'http://10.103.252.254'

    try:
        # Test basic GET request
        print('🔍 Testing GET request to echo server...')
        get_response = make_request(echo_server_url)

        print(f"Status: {get_response['statusCode']}")
        print('Echo server response:')
        data = get_response['data']
        request_data = data.get('request', {}) if isinstance(data, dict) else {}
        headers_data = request_data.get('headers', {}) if isinstance(request_data, dict) else {}

        print(f"  Request Method: {request_data.get('method', 'N/A')}")
        print(f"  Request URL: {request_data.get('url', 'N/A')}")
        print(f"  Host: {headers_data.get('host', 'N/A')}")
        print(f"  User-Agent: {headers_data.get('user-agent', 'N/A')}")

        # Test with custom headers and path
        print('\n🔍 Testing GET request with custom path and headers...')
        custom_headers = {
            'X-Custom-Header': 'mirrord-test',
            'X-Request-ID': str(int(time.time() * 1000))
        }
        custom_response = make_request(f"{echo_server_url}/api/test", headers=custom_headers)

        print(f"Status: {custom_response['statusCode']}")
        print('Echo server response with custom headers:')
        data = custom_response['data']
        request_data = data.get('request', {}) if isinstance(data, dict) else {}
        headers_data = request_data.get('headers', {}) if isinstance(request_data, dict) else {}

        print(f"  Request Path: {request_data.get('url', 'N/A')}")
        print(f"  Custom Header: {headers_data.get('x-custom-header', 'N/A')}")
        print(f"  Request ID: {headers_data.get('x-request-id', 'N/A')}")

    except Exception as error:
        print(f'❌ Error connecting to echo server: {error}')
        print('💡 Make sure the echo server is deployed and running in the cluster')
        print('   kubectl get pods -n echoserver')
        print('   kubectl get services -n echoserver')

def main():
    """
    Main function that demonstrates API requests
    """
    try:
        print('🚀 Starting API requests demonstration...\n')

        # Example 1: GitHub API
        test_github_api()
        print('\n' + '=' * 60 + '\n')

        # Example 2: JSONPlaceholder API
        # test_jsonplaceholder_api()
        # print('\n' + '=' * 60 + '\n')

        # Example 3: Echo Server (Kubernetes cluster internal)
        # test_echo_server()
        # print('\n' + '=' * 60 + '\n')

        print('\n✅ All API requests completed successfully!')

    except Exception as error:
        print(f'❌ Error occurred: {error}')
        exit(1)

if __name__ == '__main__':
    main()