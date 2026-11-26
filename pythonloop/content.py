import json, textwrap
from pathlib import Path
problems=[]
def add(id,title,topic,level,prompt,code,example,explain,time,space,tests):
    code=textwrap.dedent(code).strip()
    scope={};exec(code,scope)
    for args,expected in tests:
        actual=scope['solve'](*args)
        assert actual==expected,(id,args,actual,expected)
    problems.append(dict(id=id,title=title,topic=topic,level=level,prompt=prompt,code=code,example=example,explain=explain,time=time,space=space,testCount=len(tests)))
add('reverse','Reverse a list','Lists','Easy','Return a new list with the elements in reverse order. Leave the input unchanged.', '''
def solve(nums):
    return list(reversed(nums))
''','[1, 2, 3] → [3, 2, 1]','reversed walks backward through the list. list collects the result without changing the input.','O(n)','O(n)',[(([1,2,3],),[3,2,1]),(([],),[]),(([1],),[1])])
add('maximum','Find the maximum','Lists','Easy','Return the largest number without max(). Return None for an empty list.', '''
def solve(nums):
    if not nums:
        return None
    best = nums[0]
    for num in nums:
        if num > best:
            best = num
    return best
''','[-4, -2, -7] → -2','Start with an actual element so all-negative lists work. Scan without copying the list.','O(n)','O(1)',[(([-4,-2,-7],),-2),(([],),None),(([9],),9)])
add('dedupe','Remove duplicates','Lists','Easy','Return unique values in their original order. Values are integers.', '''
def solve(nums):
    seen = set()
    result = []
    for num in nums:
        if num not in seen:
            seen.add(num)
            result.append(num)
    return result
''','[3, 1, 3, 2, 1] → [3, 1, 2]','The set tracks membership; the output list preserves encounter order.','O(n) expected','O(n)',[(([3,1,3,2,1],),[3,1,2]),(([],),[])])
add('zeros','Move zeroes','Lists','Easy','Move all zeroes to the end in place, preserving nonzero order. Return the same list.', '''
def solve(nums):
    write = 0
    for read in range(len(nums)):
        if nums[read] != 0:
            nums[write], nums[read] = nums[read], nums[write]
            write = write + 1
    return nums
''','[0, 1, 0, 3, 12] → [1, 3, 12, 0, 0]','The write pointer marks the next nonzero destination. Swapping keeps earlier nonzero elements ordered.','O(n)','O(1)',[(([0,1,0,3,12],),[1,3,12,0,0]),(([],),[]),(([0,0],),[0,0])])
add('rotate','Rotate a list','Lists','Easy','Return a new list rotated right by nonnegative steps positions. Handle an empty list.', '''
def solve(nums, steps):
    if not nums:
        return []
    steps %= len(nums)
    if steps == 0:
        return list(nums)
    return nums[-steps:] + nums[:-steps]
''','([1, 2, 3, 4], 2) → [3, 4, 1, 2]','Modulo handles rotations larger than the list. Slicing joins the suffix and prefix.','O(n)','O(n)',[(([1,2,3,4],2),[3,4,1,2]),(([],3),[]),(([1,2],4),[1,2])])
add('prefix','Prefix sums','Lists','Easy','Return running totals of the input list.', '''
def solve(nums):
    result = []
    total = 0
    for num in nums:
        total = total + num
        result.append(total)
    return result
''','[2, -1, 4] → [2, 1, 5]','Carry a running total instead of summing every prefix again.','O(n)','O(n)',[(([2,-1,4],),[2,1,5]),(([],),[])])
add('linear','Linear search','Searching','Easy','Return the first index of target, or -1 if absent.', '''
def solve(nums, target):
    for index, num in enumerate(nums):
        if num == target:
            return index
    return -1
''','([4, 7, 7], 7) → 1','Scan from left to right and stop at the first match.','O(n)','O(1)',[(([4,7,7],7),1),(([],1),-1),(([2,3],9),-1)])
add('binary','Binary search','Searching','Easy','Given a sorted ascending list of distinct integers, return the target index or -1.', '''
def solve(nums, target):
    left, right = 0, len(nums) - 1
    while left <= right:
        middle = (left + right) // 2
        if nums[middle] == target:
            return middle
        if nums[middle] < target:
            left = middle + 1
        else:
            right = middle - 1
    return -1
''','([1, 3, 5, 7], 5) → 2','Each comparison eliminates half of the remaining sorted interval.','O(log n)','O(1)',[(([1,3,5,7],5),2),(([],2),-1),(([1],0),-1),(([1],1),0)])
add('lowerbound','Search insert position','Searching','Easy','Return the leftmost position where target can be inserted into a sorted list.', '''
def solve(nums, target):
    left, right = 0, len(nums)
    while left < right:
        middle = (left + right) // 2
        if nums[middle] < target:
            left = middle + 1
        else:
            right = middle
    return left
''','([1, 3, 3, 5], 3) → 1','Use a half-open interval. Values before left are smaller than target.','O(log n)','O(1)',[(([1,3,3,5],3),1),(([],2),0),(([1,2],9),2)])
add('firstlast','First and last occurrence','Searching','Medium','Return the first and last indices of target in a sorted list, or [-1, -1].', '''
def solve(nums, target):
    def bound(value):
        left, right = 0, len(nums)
        while left < right:
            middle = (left + right) // 2
            if nums[middle] < value:
                left = middle + 1
            else:
                right = middle
        return left
    first = bound(target)
    if first == len(nums) or nums[first] != target:
        return [-1, -1]
    return [first, bound(target + 1) - 1]
''','([1, 2, 2, 2, 5], 2) → [1, 3]','For integers, the first position of target + 1 is just after the last target.','O(log n)','O(1)',[(([1,2,2,2,5],2),[1,3]),(([],1),[-1,-1]),(([1,2],3),[-1,-1])])
add('rotated','Search a rotated list','Searching','Medium','Search a rotated, ascending list of distinct integers. Return its index or -1.', '''
def solve(nums, target):
    left, right = 0, len(nums) - 1
    while left <= right:
        middle = (left + right) // 2
        if nums[middle] == target:
            return middle
        if nums[left] <= nums[middle]:
            if nums[left] <= target < nums[middle]:
                right = middle - 1
            else:
                left = middle + 1
        else:
            if nums[middle] < target <= nums[right]:
                left = middle + 1
            else:
                right = middle - 1
    return -1
''','([4, 5, 6, 1, 2, 3], 2) → 4','One half is sorted. Check whether the target falls inside it before choosing a half.','O(log n)','O(1)',[(([4,5,6,1,2,3],2),4),(([],0),-1),(([1],0),-1),(([2,1],1),1)])
add('sqrt','Integer square root','Searching','Easy','For nonnegative integer number, return floor(sqrt(number)) without using square-root functions.', '''
def solve(number):
    left, right = 0, number
    while left <= right:
        middle = (left + right) // 2
        if middle * middle <= number:
            left = middle + 1
        else:
            right = middle - 1
    return right
''','10 → 3','Find the last integer whose square does not exceed x.','O(log(x + 1))','O(1)',[((10,),3),((0,),0),((1,),1),((16,),4)])
add('twosum','Two Sum','Hash maps','Easy','Return indices of two distinct elements that sum to target. Exactly one pair exists.', '''
def solve(nums, target):
    seen = {}
    for index, num in enumerate(nums):
        complement = target - num
        if complement in seen:
            return [seen[complement], index]
        seen[num] = index
''','([2, 7, 11, 15], 9) → [0, 1]','Look up the complement before storing the current value so an element cannot pair with itself.','O(n) expected','O(n)',[(([2,7,11,15],9),[0,1]),(([3,3],6),[0,1]),(([3,2,4],6),[1,2])])
add('duplicates','Contains duplicate','Hash maps','Easy','Return True if any integer occurs more than once.', '''
def solve(nums):
    seen = set()
    for num in nums:
        if num in seen:
            return True
        seen.add(num)
    return False
''','[1, 2, 1] → True','A set gives expected constant-time membership checks.','O(n) expected','O(n)',[(([1,2,1],),True),(([],),False),(([1,2],),False)])
add('anagram','Valid anagram','Hash maps','Easy','Return whether two strings containing only lowercase English letters contain the same character counts.', '''
def solve(first_text, second_text):
    if len(first_text) != len(second_text):
        return False
    counts = {}
    for char in first_text:
        counts[char] = counts.get(char, 0) + 1
    for char in second_text:
        if counts.get(char, 0) == 0:
            return False
        counts[char] = counts[char] - 1
    return True
''',"('anagram', 'nagaram') → True",'Count the first string, then consume those counts with the second.','O(n)','O(1), 26-letter alphabet',[(('anagram','nagaram'),True),(('rat','car'),False),(('',''),True)])
add('unique','First unique character','Hash maps','Easy','Return the index of the first non-repeating character, or -1.', '''
def solve(text):
    counts = {}
    for char in text:
        counts[char] = counts.get(char, 0) + 1
    for index, char in enumerate(text):
        if counts[char] == 1:
            return index
    return -1
''',"'leetcode' → 0",'One pass counts; another pass respects the original order.','O(n)','O(k) distinct characters',[(('leetcode',),0),(('aabb',),-1),(('',),-1)])
add('palindrome','Valid palindrome','Two pointers','Easy','Ignore non-alphanumeric characters and case. Return whether the string is a palindrome.', '''
def solve(text):
    left, right = 0, len(text) - 1
    while left < right:
        if not text[left].isalnum():
            left = left + 1
        elif not text[right].isalnum():
            right = right - 1
        elif text[left].lower() != text[right].lower():
            return False
        else:
            left = left + 1
            right = right - 1
    return True
''',"'A man, a plan, a canal: Panama' → True",'Skip punctuation at both ends and compare inward.','O(n)','O(1)',[(('A man, a plan, a canal: Panama',),True),(('race a car',),False),(('',),True)])
add('mergesorted','Merge sorted lists','Two pointers','Easy','Merge two ascending lists into one new sorted list.', '''
def solve(first_list, second_list):
    result = []
    first_index = second_index = 0
    while first_index < len(first_list) and second_index < len(second_list):
        if first_list[first_index] <= second_list[second_index]:
            result.append(first_list[first_index])
            first_index = first_index + 1
        else:
            result.append(second_list[second_index])
            second_index = second_index + 1
    result.extend(first_list[first_index:])
    result.extend(second_list[second_index:])
    return result
''','([1, 3], [2, 4]) → [1, 2, 3, 4]','Always take the smaller front element, then append the remaining suffix.','O(n + m)','O(n + m)',[(([1,3],[2,4]),[1,2,3,4]),(([],[1]),[1]),(([],[]),[])])
add('container','Container with most water','Two pointers','Medium','Nonnegative heights are spaced one unit apart. Return the maximum water area between two lines.', '''
def solve(heights):
    left, right = 0, len(heights) - 1
    best = 0
    while left < right:
        area = min(heights[left], heights[right]) * (right - left)
        best = max(best, area)
        if heights[left] < heights[right]:
            left = left + 1
        else:
            right = right - 1
    return best
''','[1, 8, 6, 2, 5, 4, 8, 3, 7] → 49','Move the shorter line: keeping it while shrinking the width cannot improve the area.','O(n)','O(1)',[(([1,8,6,2,5,4,8,3,7],),49),(([1,1],),1),(([],),0)])
add('stock','Best time to buy and sell','Sliding window','Easy','Return the largest profit from buying once and selling later. Return 0 if no profit is possible.', '''
def solve(prices):
    lowest = float('inf')
    best = 0
    for price in prices:
        lowest = min(lowest, price)
        best = max(best, price - lowest)
    return best
''','[7, 1, 5, 3, 6, 4] → 5','Track the lowest price seen so far and the best later sale.','O(n)','O(1)',[(([7,1,5,3,6,4],),5),(([7,6,4,3,1],),0),(([],),0)])
add('window','Maximum fixed-window sum','Sliding window','Easy','Given 1 <= window_size <= len(nums), return the maximum sum of any contiguous window_size elements.', '''
def solve(nums, window_size):
    window = sum(nums[index] for index in range(window_size))
    best = window
    for right in range(window_size, len(nums)):
        window = window + (nums[right] - nums[right - window_size])
        best = max(best, window)
    return best
''','([2, 1, 5, 1, 3, 2], 3) → 9','Slide by adding the incoming value and removing the outgoing one. Initialize the total without a list copy.','O(n)','O(1)',[(([2,1,5,1,3,2],3),9),(([-5,-2,-3],2),-5),(([1],1),1)])
add('substring','Longest unique substring','Sliding window','Medium','Return the length of the longest substring without repeating characters.', '''
def solve(text):
    last_seen = {}
    left = best = 0
    for right, char in enumerate(text):
        if char in last_seen:
            left = max(left, last_seen[char] + 1)
        last_seen[char] = right
        best = max(best, right - left + 1)
    return best
''',"'abcabcbb' → 3",'Move left past the previous duplicate without ever moving it backward.','O(n) expected','O(k) distinct characters',[(('abcabcbb',),3),(('bbbbb',),1),(('',),0),(('abba',),2)])
add('kadane','Maximum subarray','Common patterns','Medium','Return the largest sum of a nonempty contiguous subarray. Input is nonempty.', '''
def solve(nums):
    current = best = nums[0]
    for index in range(1, len(nums)):
        current = max(nums[index], current + nums[index])
        best = max(best, current)
    return best
''','[-2, 1, -3, 4, -1, 2, 1, -5, 4] → 6','At each position, extend the previous subarray or start a new one.','O(n)','O(1)',[(([-2,1,-3,4,-1,2,1,-5,4],),6),(([-5,-2,-3],),-2),(([1],),1)])
add('product','Product except self','Common patterns','Medium','Return products of all other elements for each index, without division.', '''
def solve(nums):
    result = [1] * len(nums)
    prefix = 1
    for index in range(len(nums)):
        result[index] = prefix
        prefix = prefix * nums[index]
    suffix = 1
    for index in range(len(nums) - 1, -1, -1):
        result[index] = result[index] * suffix
        suffix = suffix * nums[index]
    return result
''','[1, 2, 3, 4] → [24, 12, 8, 6]','Multiply the prefix before an element by the suffix after it. This also handles zeroes.','O(n)','O(1) auxiliary, O(n) output',[(([1,2,3,4],),[24,12,8,6]),(([0,2,3],),[6,0,0]),(([0,0],),[0,0]),(([],),[])])
add('brackets','Valid parentheses','Stacks','Easy','Input contains only ()[]{}. Return whether the brackets are balanced and correctly nested.', '''
def solve(brackets):
    stack = []
    pairs = {')': '(', ']': '[', '}': '{'}
    for char in brackets:
        if char not in pairs:
            stack.append(char)
        elif not stack or stack.pop() != pairs[char]:
            return False
    return not stack
''',"'([])' → True",'The most recently opened bracket must be the first one closed.','O(n)','O(n)',[(('([])',),True),(('(]',),False),(('(',),False),(('',),True)])
add('temperatures','Daily temperatures','Stacks','Medium','Return how many days until a warmer temperature for each day, or 0 if none exists.', '''
def solve(temperatures):
    result = [0] * len(temperatures)
    stack = []
    for index, temperature in enumerate(temperatures):
        while stack and temperatures[stack[-1]] < temperature:
            previous = stack.pop()
            result[previous] = index - previous
        stack.append(index)
    return result
''','[73, 74, 75, 71, 69, 72, 76, 73] → [1, 1, 4, 2, 1, 1, 0, 0]','Keep unresolved day indices in a decreasing-temperature stack. Each index enters and leaves once.','O(n)','O(n)',[(([73,74,75,71,69,72,76,73],),[1,1,4,2,1,1,0,0]),(([30,30],),[0,0]),(([],),[])])
add('intervals','Merge intervals','Common patterns','Medium','Merge overlapping closed intervals. Each interval is [start, end], with start <= end.', '''
def solve(intervals):
    merged = []
    for start, end in sorted(intervals):
        if merged and start <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])
    return merged
''','[[1, 3], [2, 6], [8, 10]] → [[1, 6], [8, 10]]','Sort by start; any overlap must extend the most recently merged interval.','O(n log n)','O(n)',[(([[1,3],[2,6],[8,10]],),[[1,6],[8,10]]),(([],),[]),(([[1,4],[4,5]],),[[1,5]])])
add('climb','Climbing stairs','Dynamic programming','Easy','You can take 1 or 2 steps. Return the number of ways to climb step_count steps, with step_count >= 0 and one empty way for step_count = 0.', '''
def solve(step_count):
    previous, current = 1, 1
    for _ in range(step_count):
        previous, current = current, previous + current
    return previous
''','4 → 5','Ways to reach a step equal the sum of ways to reach its previous two steps.','O(n)','O(1)',[((0,),1),((1,),1),((4,),5),((5,),8)])
add('robber','House robber','Dynamic programming','Medium','Return the maximum sum of non-adjacent values in a list of nonnegative integers.', '''
def solve(nums):
    two_back = one_back = 0
    for num in nums:
        two_back, one_back = one_back, max(one_back, two_back + num)
    return one_back
''','[2, 7, 9, 3, 1] → 12','For each house, skip it or add its value to the best total from two houses back.','O(n)','O(1)',[(([2,7,9,3,1],),12),(([],),0),(([2,1,1,2],),4)])
add('subsets','Generate subsets','Common patterns','Medium','Return all subsets of distinct integers, in the iterative order shown. Start with the empty subset.', '''
def solve(nums):
    result = [[]]
    for num in nums:
        new_subsets = []
        for subset in result:
            new_subsets.append(subset + [num])
        result.extend(new_subsets)
    return result
''','[1, 2] → [[], [1], [2], [1, 2]]','Each new value doubles the collection: keep existing subsets, then copy each with the value included.','O(n × 2ⁿ)','O(n × 2ⁿ)',[(([1,2],),[[],[1],[2],[1,2]]),(([],),[[]])])
from hard_content import populate
populate(add)
assert len({problem['id'] for problem in problems}) == len(problems)
walkthroughs = {}
for line in Path('walkthroughs.txt').read_text().splitlines():
    problem_id, detail, *steps = line.split('|')
    assert problem_id not in walkthroughs and len(steps) >= 2
    walkthroughs[problem_id] = detail, steps
assert set(walkthroughs) == {problem['id'] for problem in problems}
for problem in problems:
    detail, steps = walkthroughs[problem['id']]
    problem['prompt'] += ' ' + detail
    problem['exampleSteps'] = steps
Path('dist/problems.json').write_text(json.dumps(problems,indent=2))
print(f'{len(problems)} solutions passed {sum(p["testCount"] for p in problems)} example and edge-case tests')
