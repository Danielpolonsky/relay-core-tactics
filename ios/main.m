// Relay for personal iPhone testing. The web app owns saves, accounts and matches.
#import <UIKit/UIKit.h>
#import <WebKit/WebKit.h>

static NSString *const RelayHost = @"relay-core-tactics.daniel-polonsky22.workers.dev";
static NSString *const RelayURL = @"https://relay-core-tactics.daniel-polonsky22.workers.dev/?standalone=1";

static BOOL isRelay(NSURL *url) {
    return [url.scheme.lowercaseString isEqualToString:@"https"] &&
           [url.host.lowercaseString isEqualToString:RelayHost] &&
           (!url.port || url.port.integerValue == 443) && !url.user && !url.password;
}

@interface RelayController : UIViewController <WKNavigationDelegate>
@property(nonatomic,strong) WKWebView *game;
@property(nonatomic,strong) UIActivityIndicatorView *spinner;
@property(nonatomic,strong) UIButton *retry;
@property(nonatomic) NSUInteger attempt;
@end

@implementation RelayController
- (BOOL)prefersStatusBarHidden { return YES; }
- (BOOL)prefersHomeIndicatorAutoHidden { return YES; }

- (void)viewDidLoad {
    [super viewDidLoad];
    self.view.backgroundColor = [UIColor colorWithRed:0.04 green:0.13 blue:0.11 alpha:1];
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    config.websiteDataStore = [WKWebsiteDataStore defaultDataStore];
    config.allowsInlineMediaPlayback = YES;
    // The native window owns the edges. Disable the PWA-only header and
    // service worker. Keep the game on its usual HTTPS origin for API calls.
    NSString *boot = @"window.RELAY_STANDALONE=true;"
        "document.addEventListener('DOMContentLoaded',()=>{"
        "document.querySelector('.ios-status-strip')?.remove();"
        "document.querySelector('.install-hint')?.remove();"
        "},{once:true});";
    [config.userContentController addUserScript:[[WKUserScript alloc]
        initWithSource:boot injectionTime:WKUserScriptInjectionTimeAtDocumentStart
        forMainFrameOnly:YES]];
    self.game = [[WKWebView alloc] initWithFrame:self.view.bounds configuration:config];
    self.game.navigationDelegate = self;
    self.game.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
    self.game.opaque = NO;
    self.game.backgroundColor = UIColor.clearColor;
    UIScrollView *scroll = self.game.scrollView;
    scroll.backgroundColor = UIColor.clearColor;
    scroll.contentInsetAdjustmentBehavior = UIScrollViewContentInsetAdjustmentNever;
    scroll.bounces = NO;
    scroll.scrollsToTop = NO;
    scroll.showsVerticalScrollIndicator = NO;
    scroll.showsHorizontalScrollIndicator = NO;
    [self.view addSubview:self.game];
    self.spinner = [[UIActivityIndicatorView alloc] initWithActivityIndicatorStyle:UIActivityIndicatorViewStyleLarge];
    self.spinner.color = UIColor.whiteColor;
    self.spinner.hidesWhenStopped = YES;
    [self.view addSubview:self.spinner];
    self.retry = [UIButton buttonWithType:UIButtonTypeSystem];
    [self.retry setTitle:@"Couldn’t load Relay. Tap to retry." forState:UIControlStateNormal];
    [self.retry setTitleColor:UIColor.whiteColor forState:UIControlStateNormal];
    [self.retry addTarget:self action:@selector(loadGame) forControlEvents:UIControlEventTouchUpInside];
    [self.view addSubview:self.retry];
    [self loadGame];
}

- (void)viewDidLayoutSubviews {
    [super viewDidLayoutSubviews];
    CGRect bounds = self.view.bounds;
    self.game.frame = bounds;
    self.spinner.center = CGPointMake(bounds.size.width / 2, bounds.size.height / 2);
    self.retry.frame = CGRectMake(8, bounds.size.height / 2 - 32, bounds.size.width - 16, 64);
    if ([self.game.scrollView respondsToSelector:@selector(topEdgeEffect)]) {
        self.game.scrollView.topEdgeEffect.hidden = YES;
        self.game.scrollView.bottomEdgeEffect.hidden = YES;
    }
}

- (void)loadGame {
    self.attempt++;
    self.retry.hidden = YES;
    self.game.alpha = 0;
    [self.spinner startAnimating];
    NSURLRequest *request = [NSURLRequest requestWithURL:[NSURL URLWithString:RelayURL]
        cachePolicy:NSURLRequestReloadIgnoringLocalCacheData timeoutInterval:30];
    [self.game loadRequest:request];
    NSUInteger generation = self.attempt;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 45 * NSEC_PER_SEC),dispatch_get_main_queue(),^{
        if (generation == self.attempt && self.game.alpha < 1) [self showRetry];
    });
}

- (void)showRetry {
    self.attempt++;
    [self.game stopLoading];
    self.game.alpha = 0;
    [self.spinner stopAnimating];
    self.retry.hidden = NO;
}

- (void)webView:(WKWebView *)webView decidePolicyForNavigationAction:(WKNavigationAction *)action
 decisionHandler:(void (^)(WKNavigationActionPolicy))decide {
    BOOL allowed = action.targetFrame.isMainFrame && isRelay(action.request.URL);
    decide(allowed ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}

- (void)webView:(WKWebView *)webView decidePolicyForNavigationResponse:(WKNavigationResponse *)response
 decisionHandler:(void (^)(WKNavigationResponsePolicy))decide {
    NSHTTPURLResponse *http = (NSHTTPURLResponse *)response.response;
    BOOL ok = isRelay(http.URL) && [http isKindOfClass:NSHTTPURLResponse.class] &&
              http.statusCode >= 200 && http.statusCode < 300 && response.canShowMIMEType;
    decide(ok ? WKNavigationResponsePolicyAllow : WKNavigationResponsePolicyCancel);
    if (!ok && self.game.alpha < 1) [self showRetry];
}

// Module initialization waits for game data after the document load event.
- (void)checkGame:(NSUInteger)generation {
    if (generation != self.attempt) return;
    [self.game evaluateJavaScript:@"!!document.querySelector('#modal-root .modal, #tiles [data-hex]')"
        completionHandler:^(id result, NSError *error){
        if (generation != self.attempt) return;
        if ([result isKindOfClass:NSNumber.class] && [result boolValue]) {
            [self.spinner stopAnimating];
            self.game.alpha = 1;
            self.retry.hidden = YES;
            [self.view setNeedsLayout];
        } else {
            dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC / 4),dispatch_get_main_queue(),^{
                [self checkGame:generation];
            });
        }
    }];
}
- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)navigation {
    if (self.game.alpha < 1 && self.retry.hidden) [self checkGame:self.attempt];
}
- (void)webView:(WKWebView *)webView didFailProvisionalNavigation:(WKNavigation *)navigation
      withError:(NSError *)error {
    if (error.code != NSURLErrorCancelled) [self showRetry];
}
- (void)webView:(WKWebView *)webView didFailNavigation:(WKNavigation *)navigation
      withError:(NSError *)error {
    if (error.code != NSURLErrorCancelled) [self showRetry];
}
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView { [self showRetry]; }
@end

@interface RelayScene : UIResponder <UIWindowSceneDelegate>
@property(nonatomic,strong) UIWindow *window;
@end
@implementation RelayScene
- (void)scene:(UIScene *)scene willConnectToSession:(UISceneSession *)session
      options:(UISceneConnectionOptions *)options {
    self.window = [[UIWindow alloc] initWithWindowScene:(UIWindowScene *)scene];
    self.window.rootViewController = [RelayController new];
    [self.window makeKeyAndVisible];
}
@end
@interface RelayApp : UIResponder <UIApplicationDelegate>
@end
@implementation RelayApp
@end
int main(int argc, char *argv[]) {
    @autoreleasepool { return UIApplicationMain(argc, argv, nil, @"RelayApp"); }
}
