---
title: "Understanding SSL Certificates for Secure Web Connections"
published:
created: 2026-07-01
description: "Learn what SSL certificates are, how they secure data with encryption, and the types of validation and certificates for website security."
tags:
  - "clippings"
---
## Understanding SSL certificates

Explore the purpose and function of SSL certificates in securing data transfer between browsers and servers. Understand the differences between SSL and TLS, how certificates establish encrypted connections, and the various validation levels and certificate types to protect websites effectively.

## What are SSL certificates?

When a user accesses a website, data is transferred between the client (browser) and the server (website). This data is not safe to send in the clear because it may be read by an attacker. This is a problem if we are sending sensitive data like credit card details, passwords, or personal information over the Internet.

**SSL (Secure Sockets Layer)** certificates create an encrypted environment between a client and a server. A Secure Sockets Layer certificate (SSL certificate) is a small data file installed on a Web server that allows for a secure connection between the server and a web browser.

The certificate is base64 encoded and contains the following information:

- Name of the entity to which the certificate was issued.
- The public key required for encryption and digital signature verification.
- The digital signature created with the private key of the certificate issuer.

> SSL is a protocol that is used to secure the HTTP. SSL is deprecated now and Transport Layer Security (TLS) protocol is used instead. Most SSL certificates today also support the Transport Layer Security (TLS) protocol, which is considered to be more secure than SSL.

The application owner should install the SSL certificate on its web server. When an application is secured by an SSL certificate then its URL starts with `https` instead of `http`.

In the below screenshot you might have noticed a **lock** symbol before the URL. This symbol tells that this website is secured by a certificate.

![](https://www.educative.io/api/collection/6650775272947712/6366281604268032/page/6431763246088192/image/6246781051469824)

We can click on the lock symbol to get more details about the certificate as shown in the image below. We can see the certificate and also see which Certification Authority (CA) issued this certificate.

> A Certification Authority (CA) is a company or an organization which is trusted to sign, issue and revoke digital certificates. Some of the most popular certification authorities are Sectigo SSL, Symantec SSL, RapidSSL, GeoTrust SSL, and Thawte SSL.

![](https://www.educative.io/api/collection/6650775272947712/6366281604268032/page/6431763246088192/image/5068541498753024)

## SSL certificates validation level

Before a Certification Authority (CA) issues an SSL certificate to an organization, they have to validate the organization. The CA needs to validate that the organization is doing legal business and owns the domain. This is what’s known as SSL certificate validation.

There are three main types of validations:

### 1\. Domain Validation Certificates

Domain Validation SSL or DV SSL is the most basic type of SSL certificate. This type of certificate can be obtained in a few minutes and is not very expensive. This certificate is suitable for websites that just need encryption and nothing more.

To obtain this certificate, an applicant needs to prove their control over the domain name only. The issued certificate contains the domain name that was supplied to the certification authority within the certificate request.

### 2\. Organization Validation Certificates

To acquire this certificate, the applicant needs to prove that their company is a registered and legally accountable business. Getting this certificate may take 3-4 days, as the business is vetted to confirm that it is a legal business. This type of certificate is suitable for sites that need the user to authenticate.

The OV SSL provides a way for customers to check the verified business information in the certificate details section. This is not available in Domain Validation Certificates.

### 3\. Extended Validation Certificates

This certificate is very expensive and takes some time, as a lot of vetting is done before this certificate is issued. This is suitable for applications that ask for confidential details of users like credit card numbers.

This certificate can be easily distinguished from the other two certificates, as the URLs of websites with this certificate have a green address bar containing the company name.

![](https://www.educative.io/api/collection/6650775272947712/6366281604268032/page/6431763246088192/image/5473111848779776)

> The green address bar is visible only in **Internet Explorer**. In Firefox and Chrome, the EV and DV certificates are displayed similarly with just a lock icon.

## Types of SSL certificates

The SSL certificates can be divided into three types based on the number of domains it protects.

### 1\. Single-name SSL certificates

A single-name SSL certificate can only be used on a single domain or IP. It is not applicable on sub domains. For example, if [www.mysite.com](http://www.mysite.com/) has a certificate then it is not applicable to [blog.mysite.com](http://blog.mysite.com/).

This is the default SSL certificate type and it is available at all validation levels.

### 2\. Wildcard SSL certificates

A wildcard SSL certificate is applicable to a domain and all its subdomains. For example, if \*.mysite.com has a wildcard certificate then this certificate will be applicable on all its sub-domains like [contact.mysite.com](http://contact.mysite.com/) or [mail.mysite.com](http://mail.mysite.com/) will also have the certificate.

### 3\. Multi-Domain SSL Certificates

A multi-domain SSL certificate lists multiple distinct domains on one certificate. With an MDC, domains that are not subdomains of each other can share a certificate. For example, domains like [www.mysite.com](http://www.mysite.com/), [www.example.com](http://www.example.com/), and [www.abc.com](http://www.abc.com/) can share the same certificate.

---

In the next lesson, we will discuss HTTPS.

What is Encryption?

What is HTTPS, and How Does it Work?

Ask