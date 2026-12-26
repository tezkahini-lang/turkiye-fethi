<?php

namespace App\Services;

use Illuminate\Validation\ValidationException;

class NameGuard
{
    // Normalized lowercase blocklist: Turkish & English profanity, slurs, ethnic/sectarian terms, reserved words
    private const BLOCKED = [
        // Turkish profanity / slurs
        'amk', 'aq', 'amq', 'amina', 'amcik', 'sik', 'siker', 'sikis', 'siktir', 'orospu', 'oc', 'oç', 'pic',
        'piç', 'yarrak', 'yarak', 'tasak', 'tassak', 'got', 'gotveren', 'ibne', 'puşt', 'pust', 'kahpe',
        'kaltak', 'pezevenk', 'gavat', 'fahise', 'surtuk', 'mal', 'salak', 'gerizekali', 'aptal', 'bok',
        'yavsak', 'dangalak', 'haysiyetsiz', 'serefsiz', 'alçak', 'alcak', 'kancik', 'kevase', 'domuz',
        // English profanity / slurs
        'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dick', 'cock', 'pussy', 'cunt', 'whore', 'slut',
        'nigger', 'nigga', 'faggot', 'retard', 'nazi', 'hitler', 'porn', 'sex', 'sexy', 'hell', 'damn',
        // Ethnic / sectarian / divisive terms
        'kurt', 'kurd', 'kurdistan', 'cerkez', 'cerkes', 'laz', 'arap', 'ermeni', 'rum', 'suryani', 'zaza',
        'bosnak', 'arnavut', 'gurcu', 'roman', 'cingene', 'alevi', 'sunni', 'yahudi', 'yunan', 'rus',
        'ingiliz', 'fransiz', 'alman', 'amerikan', 'pkk', 'ypg', 'feto', 'isid', 'deas', 'teror', 'terorist',
        // Reserved / impersonation
        'admin', 'yonetici', 'moderator', 'sistem', 'system', 'support', 'destek', 'resmi',
    ];

    public static function validateCleanName(string $raw, string $label = 'Ad', int $min = 3, int $max = 24): string
    {
        $clean = preg_replace('/\s+/u', ' ', trim($raw)) ?? '';

        if (mb_strlen($clean, 'UTF-8') < $min || mb_strlen($clean, 'UTF-8') > $max) {
            throw ValidationException::withMessages([
                'name' => "{$label} {$min}–{$max} harf arasında olmalıdır.",
            ]);
        }

        if (preg_match('/[0-9]/u', $clean)) {
            throw ValidationException::withMessages([
                'name' => "{$label} içinde sayı kullanılamaz.",
            ]);
        }

        if (preg_match('/[qwxQWX]/u', $clean)) {
            throw ValidationException::withMessages([
                'name' => "{$label} içinde yalnızca Türkçe harfler kullanılabilir (Q, W, X yasaktır).",
            ]);
        }

        if (!preg_match('/^[a-zA-ZçÇğĞıİöÖşŞüÜ ]+$/u', $clean)) {
            throw ValidationException::withMessages([
                'name' => "{$label} içinde yalnızca Türkçe harfler ve boşluk kullanılabilir.",
            ]);
        }

        self::assertNoBlockedTerms($clean);
        return self::titleCaseTr($clean);
    }

    public static function validateAndFormat(string $raw): string
    {
        $clean = preg_replace('/\s+/u', ' ', trim($raw)) ?? '';

        if (mb_strlen($clean, 'UTF-8') < 2 || mb_strlen($clean, 'UTF-8') > 28) {
            throw ValidationException::withMessages([
                'name' => 'Hanlık adı 2–28 harf arasında olmalıdır.',
            ]);
        }

        // Reject any numbers
        if (preg_match('/[0-9]/u', $clean)) {
            throw ValidationException::withMessages([
                'name' => 'Hanlık adında sayı kullanılamaz.',
            ]);
        }

        // Reject English-only letters Q, W, X
        if (preg_match('/[qwxQWX]/u', $clean)) {
            throw ValidationException::withMessages([
                'name' => 'Hanlık adında yalnızca Türkçe harfler kullanılabilir (Q, W, X yasaktır).',
            ]);
        }

        // Strict Turkish alphabet + spaces only
        if (!preg_match('/^[a-zA-ZçÇğĞıİöÖşŞüÜ ]+$/u', $clean)) {
            throw ValidationException::withMessages([
                'name' => 'Hanlık adında yalnızca Türkçe harfler ve boşluk kullanılabilir.',
            ]);
        }

        // Strip trailing "hanlığı / hanligi" before profanity & formatting checks
        $base = preg_replace('/\s+hanl[ıi][ğg][ıi]$/iu', '', $clean) ?? $clean;
        $base = trim($base);
        if (mb_strlen($base, 'UTF-8') < 2) {
            throw ValidationException::withMessages([
                'name' => 'Geçerli bir hanlık adı gir (en az 2 harf).',
            ]);
        }

        self::assertNoBlockedTerms($base);

        // Clean Turkish title casing + " Hanlığı" suffix
        $titled = self::titleCaseTr($base);
        return $titled . ' Hanlığı';
    }

    private const SUBSTRING_BLOCKED = [
        'amina', 'amcik', 'siker', 'sikis', 'siktir', 'orospu', 'yarrak', 'yarak', 'tasak', 'tassak',
        'gotveren', 'ibne', 'pust', 'kahpe', 'kaltak', 'pezevenk', 'gavat', 'fahise', 'surtuk',
        'gerizekali', 'yavsak', 'dangalak', 'haysiyetsiz', 'serefsiz', 'kancik', 'kevase',
        'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'pussy', 'cunt', 'whore', 'slut',
        'nigger', 'nigga', 'faggot', 'retard', 'hitler', 'nazi',
    ];

    private static function assertNoBlockedTerms(string $base): void
    {
        $folded = self::fold($base);
        $collapsed = str_replace(' ', '', $folded);
        $words = array_filter(explode(' ', $folded));

        foreach (self::BLOCKED as $bad) {
            $badFold = self::fold($bad);
            if ($badFold === '') continue;
            // Match exact words so legitimate Turkish/historical names like "Bozkurt", "Kurtuluş", "Erzurum", "Çorum", "Romanos" are allowed.
            if (in_array($badFold, $words, true) || $collapsed === $badFold) {
                throw ValidationException::withMessages([
                    'name' => 'Bu isim uygunsuz veya yasaklı ifade içeriyor. Başka bir ad seç.',
                ]);
            }
        }

        foreach (self::SUBSTRING_BLOCKED as $bad) {
            if (str_contains($folded, $bad) || str_contains($collapsed, $bad)) {
                throw ValidationException::withMessages([
                    'name' => 'Bu isim uygunsuz veya yasaklı ifade içeriyor. Başka bir ad seç.',
                ]);
            }
        }
    }

    private static function fold(string $s): string
    {
        $map = [
            'Ç' => 'c', 'ç' => 'c',
            'Ğ' => 'g', 'ğ' => 'g',
            'İ' => 'i', 'I' => 'i', 'ı' => 'i',
            'Ö' => 'o', 'ö' => 'o',
            'Ş' => 's', 'ş' => 's',
            'Ü' => 'u', 'ü' => 'u',
        ];
        $s = strtr($s, $map);
        $s = strtolower($s);
        // Collapse 3+ repeated letters (e.g., "siiik" -> "siik" -> caught)
        return preg_replace('/(.)\1{2,}/', '$1$1', $s) ?? $s;
    }

    private static function titleCaseTr(string $s): string
    {
        $lowerMap = ['I' => 'ı', 'İ' => 'i', 'Ç' => 'ç', 'Ğ' => 'ğ', 'Ö' => 'ö', 'Ş' => 'ş', 'Ü' => 'ü'];
        $upperMap = ['ı' => 'I', 'i' => 'İ', 'ç' => 'Ç', 'ğ' => 'Ğ', 'ö' => 'Ö', 'ş' => 'Ş', 'ü' => 'Ü'];
        $words = preg_split('/\s+/u', trim($s)) ?: [];
        $out = [];
        foreach ($words as $w) {
            if ($w === '') continue;
            $first = mb_substr($w, 0, 1, 'UTF-8');
            $rest = mb_substr($w, 1, null, 'UTF-8');
            $firstUp = $upperMap[$first] ?? mb_strtoupper($first, 'UTF-8');
            $restLow = mb_strtolower(strtr($rest, $lowerMap), 'UTF-8');
            $out[] = $firstUp . $restLow;
        }
        return implode(' ', $out);
    }
}
